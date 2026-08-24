/**
 * Spike 3: timetable encoding for CP-SAT on synthetic school data.
 * Default target: 20 groups × 30 activities, 40 teachers, 5×7 slots.
 */
import { performance } from 'node:perf_hooks';
import { writeFileSync } from 'node:fs';
import { CpModel, CpSolver } from 'or-tools-wasm/cp-sat';

const DAYS = 5;
const HOURS = 7;
const NUM_SLOTS = DAYS * HOURS;

const SIZE = process.env.SPIKE_SIZE || 'full'; // smoke | medium | full
const CONFIG =
  SIZE === 'smoke'
    ? { groups: 4, teachers: 8, perGroup: 10 }
    : SIZE === 'medium'
      ? { groups: 10, teachers: 20, perGroup: 20 }
      : { groups: 20, teachers: 40, perGroup: 30 };

function dayOf(slot) {
  return Math.floor(slot / HOURS);
}

function generateInstance() {
  const teachers = Array.from({ length: CONFIG.teachers }, (_, i) => `T${i + 1}`);
  const groups = Array.from({ length: CONFIG.groups }, (_, i) => `G${i + 1}`);
  const rooms = Array.from({ length: 25 }, (_, i) => `R${i + 1}`);
  const activities = [];
  let id = 1;
  for (const group of groups) {
    for (let k = 0; k < CONFIG.perGroup; k++) {
      activities.push({
        id: id++,
        teacher: teachers[(id + k) % teachers.length],
        group,
        duration: k % 7 === 0 ? 2 : 1,
      });
    }
  }
  const teacherUnavailable = new Map();
  for (let i = 0; i < teachers.length; i += 5) {
    teacherUnavailable.set(teachers[i], new Set([NUM_SLOTS - 1]));
  }
  return { teachers, groups, rooms, activities, teacherUnavailable };
}

function buildModel(instance) {
  const { activities, teacherUnavailable } = instance;
  const model = new CpModel();
  /** @type {Map<number, Map<number, any>>} */
  const startVars = new Map();

  // Precompute: for each (resourceType, resourceId, slot) -> literals covering it
  /** @type {Map<string, any[]>} */
  const teacherSlot = new Map();
  /** @type {Map<string, any[]>} */
  const groupSlot = new Map();

  const key = (res, slot) => `${res}#${slot}`;

  for (const a of activities) {
    const bySlot = new Map();
    const lits = [];
    const unavailable = teacherUnavailable.get(a.teacher);
    for (let t = 0; t < NUM_SLOTS; t++) {
      const hour = t % HOURS;
      if (hour + a.duration > HOURS) continue;
      let blocked = false;
      for (let d = 0; d < a.duration; d++) {
        if (unavailable?.has(t + d)) blocked = true;
      }
      if (blocked) continue;
      const lit = model.newBoolVar(`s_${a.id}_${t}`);
      bySlot.set(t, lit);
      lits.push(lit);
      for (let d = 0; d < a.duration; d++) {
        const slot = t + d;
        const tk = key(a.teacher, slot);
        const gk = key(a.group, slot);
        if (!teacherSlot.has(tk)) teacherSlot.set(tk, []);
        if (!groupSlot.has(gk)) groupSlot.set(gk, []);
        teacherSlot.get(tk).push(lit);
        groupSlot.get(gk).push(lit);
      }
    }
    if (!lits.length) throw new Error(`No starts for ${a.id}`);
    model.addExactlyOne(lits);
    startVars.set(a.id, bySlot);
  }

  for (const lits of teacherSlot.values()) {
    if (lits.length > 1) model.addAtMostOne(lits);
  }
  for (const lits of groupSlot.values()) {
    if (lits.length > 1) model.addAtMostOne(lits);
  }

  // Soft late penalty (optional; skip for smoke speed)
  if (SIZE !== 'smoke') {
    const late = [];
    for (const a of activities) {
      for (const [t, lit] of startVars.get(a.id)) {
        if (t % HOURS >= 5) late.push(lit);
      }
    }
    if (late.length) {
      let obj = late[0];
      for (let i = 1; i < late.length; i++) obj = obj.plus(late[i]);
      model.minimize(obj);
    }
  }

  return { model, startVars };
}

async function main() {
  const instance = generateInstance();
  console.error(`Building model: ${instance.activities.length} activities (${SIZE})...`);

  const buildStart = performance.now();
  const { model, startVars } = buildModel(instance);
  const buildMs = performance.now() - buildStart;
  console.error(`Model built in ${Math.round(buildMs)} ms`);

  const solver = new CpSolver();
  const solveStart = performance.now();
  const status = await solver.solve(model, {
    numWorkers: 1,
    maxTimeInSeconds: SIZE === 'full' ? 120 : 30,
  });
  const solveMs = performance.now() - solveStart;
  const statusName = solver.statusName(status);
  console.error(`Solve done: ${statusName} in ${Math.round(solveMs)} ms`);

  let assigned = 0;
  const sample = [];
  const hasSolution = statusName === 'OPTIMAL' || statusName === 'FEASIBLE';
  if (hasSolution) {
    for (const a of instance.activities) {
      for (const [t, lit] of startVars.get(a.id)) {
        const on = solver.value(lit) === 1;
        if (on) {
          assigned++;
          if (sample.length < 5) {
            sample.push({
              id: a.id,
              teacher: a.teacher,
              group: a.group,
              day: dayOf(t),
              hour: t % HOURS,
              duration: a.duration,
            });
          }
          break;
        }
      }
    }
  }

  const report = {
    size: SIZE,
    instance: {
      days: DAYS,
      hours: HOURS,
      groups: CONFIG.groups,
      teachers: CONFIG.teachers,
      activities: instance.activities.length,
    },
    timing: { buildModelMs: Math.round(buildMs), solveMs: Math.round(solveMs) },
    result: {
      status: statusName,
      assigned,
      objective: hasSolution ? solver.objectiveValue() : null,
      sample,
    },
    encodingNotes: [
      'Boolean start[a][t] + ExactlyOne',
      'AtMostOne over starts covering each (teacher|group, slot)',
      'Soft late-start objective (medium/full)',
    ],
    viability:
      hasSolution && assigned === instance.activities.length
        ? 'OK'
        : `PARTIAL_OR_FAIL status=${statusName} assigned=${assigned}`,
  };

  console.log(JSON.stringify(report, null, 2));
  writeFileSync(new URL('./report.json', import.meta.url), JSON.stringify(report, null, 2));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
