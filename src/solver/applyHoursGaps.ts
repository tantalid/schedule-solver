import { LinearExpr } from 'or-tools-wasm/cp-sat';
import type { BoolVar, CpModel } from 'or-tools-wasm/cp-sat';
import type {
  EncodingPlan,
  GapConstraint,
  MinHoursConstraint,
  OccupiedGroup,
  PreferredStartConstraint,
} from './encode';

function isHard(weight: number): boolean {
  return weight >= 100;
}

function linkOr(model: CpModel, target: BoolVar, lits: BoolVar[]): void {
  if (lits.length === 0) {
    model.addBoolAnd([target.not()]);
    return;
  }
  for (const lit of lits) model.addImplication(lit, target);
  model.addBoolOr([...lits, target.not()]);
}

function occupiedBool(
  model: CpModel,
  varByKey: Map<string, BoolVar>,
  group: OccupiedGroup,
  falseVar: BoolVar,
): BoolVar {
  const lits = group.startKeys
    .map((k) => varByKey.get(k))
    .filter((v): v is BoolVar => v != null);
  if (lits.length === 0) return falseVar;
  if (lits.length === 1) return lits[0]!;
  const occ = model.newBoolVar(group.key);
  linkOr(model, occ, lits);
  return occ;
}

function dayGapSum(
  model: CpModel,
  occupied: BoolVar[],
  prefix: string,
): LinearExpr {
  const hours = occupied.length;
  if (hours === 0) return LinearExpr.constant(0);

  const hasBefore: BoolVar[] = [];
  const hasAfter: BoolVar[] = [];
  for (let h = 0; h < hours; h++) {
    hasBefore.push(model.newBoolVar(`${prefix}hb${h}`));
    hasAfter.push(model.newBoolVar(`${prefix}ha${h}`));
  }

  model.addBoolAnd([hasBefore[0]!.not()]);
  for (let h = 1; h < hours; h++) {
    linkOr(model, hasBefore[h]!, [occupied[h - 1]!, hasBefore[h - 1]!]);
  }

  model.addBoolAnd([hasAfter[hours - 1]!.not()]);
  for (let h = hours - 2; h >= 0; h--) {
    linkOr(model, hasAfter[h]!, [occupied[h + 1]!, hasAfter[h + 1]!]);
  }

  const gaps: BoolVar[] = [];
  for (let h = 0; h < hours; h++) {
    const gap = model.newBoolVar(`${prefix}g${h}`);
    const occ = occupied[h]!;
    model.addImplication(gap, occ.not());
    model.addImplication(gap, hasBefore[h]!);
    model.addImplication(gap, hasAfter[h]!);
    model.add(
      hasBefore[h]!.plus(hasAfter[h]!).minus(occ).minus(gap).le(1),
    );
    gaps.push(gap);
  }
  return LinearExpr.sum(gaps) as LinearExpr;
}

function boundSum(
  model: CpModel,
  sum: LinearExpr,
  bound: number,
  weight: number,
  slackName: string,
  slackCap: number,
): LinearExpr | null {
  if (isHard(weight)) {
    model.add(sum.le(bound));
    return null;
  }
  const slack = model.newIntVar(0, Math.max(0, slackCap), slackName);
  model.add(sum.minus(slack).le(bound));
  return slack.times(Math.max(1, 100 - weight));
}

function lowerBoundSum(
  model: CpModel,
  sum: LinearExpr,
  c: MinHoursConstraint,
  occupied: BoolVar[],
  index: number,
): LinearExpr | null {
  const required = c.allowEmptyDays
    ? (() => {
        const dayUsed = model.newBoolVar(`min_hours_${index}_used`);
        linkOr(model, dayUsed, occupied);
        return dayUsed.times(c.minHours);
      })()
    : LinearExpr.constant(c.minHours);

  if (isHard(c.weight)) {
    model.add(sum.ge(required));
    return null;
  }
  const slack = model.newIntVar(
    0,
    Math.max(0, c.minHours),
    `min_hours_slack_${index}`,
  );
  model.add(sum.plus(slack).ge(required));
  return slack.times(Math.max(1, 100 - c.weight));
}

/** Post occupancy, hours, and gap constraints. Returns extra minimize terms.
 * Worker wiring is typechecked via `npm run build`; gap semantics are in `gaps.test.ts`.
 */
export function applyHoursAndGaps(
  model: CpModel,
  varByKey: Map<string, BoolVar>,
  plan: EncodingPlan,
): LinearExpr | null {
  const falseVar = model.newBoolVar('occ_false');
  model.addBoolAnd([falseVar.not()]);

  const occupiedByKey = new Map<string, BoolVar>();
  for (const group of plan.occupiedGroups) {
    occupiedByKey.set(
      group.key,
      occupiedBool(model, varByKey, group, falseVar),
    );
  }

  const lit = (key: string): BoolVar => occupiedByKey.get(key) ?? falseVar;

  let extra: LinearExpr | null = null;
  const addExtra = (term: LinearExpr | null) => {
    if (!term) return;
    extra = extra ? extra.plus(term) : term;
  };

  plan.maxHoursConstraints.forEach((c, index) => {
    const vars = c.occupiedKeys.map(lit);
    const sum =
      vars.length === 0 ? LinearExpr.constant(0) : (LinearExpr.sum(vars) as LinearExpr);
    addExtra(
      boundSum(
        model,
        sum,
        c.maxHours,
        c.weight,
        `hours_slack_${index}`,
        Math.max(vars.length, c.maxHours),
      ),
    );
  });

  plan.minHoursConstraints.forEach((c, index) => {
    const vars = c.occupiedKeys.map(lit);
    const sum =
      vars.length === 0
        ? LinearExpr.constant(0)
        : (LinearExpr.sum(vars) as LinearExpr);
    addExtra(lowerBoundSum(model, sum, c, vars, index));
  });

  plan.gapConstraints.forEach((c: GapConstraint, index) => {
    const daySums = c.days.map((day, dayIndex) =>
      dayGapSum(
        model,
        day.occupiedKeys.map(lit),
        `gap_${index}_${dayIndex}_`,
      ),
    );
    const sum =
      daySums.length === 0
        ? LinearExpr.constant(0)
        : daySums.length === 1
          ? daySums[0]!
          : (LinearExpr.sum(daySums) as LinearExpr);
    const slackCap = c.days.reduce((n, d) => n + d.occupiedKeys.length, 0);
    addExtra(
      boundSum(model, sum, c.maxGaps, c.weight, `gap_slack_${index}`, slackCap),
    );
  });

  plan.preferredStartConstraints.forEach(
    (c: PreferredStartConstraint, index) => {
      const occupied = c.occupiedKeys.map(lit);
      const before = c.beforeKeys.map(lit);
      const atOrBefore = c.atOrBeforeKeys.map(lit);
      const chosen = c.chosenKey ? lit(c.chosenKey) : falseVar;
      const dayUsed = model.newBoolVar(`pstart_${index}_used`);
      linkOr(model, dayUsed, occupied);

      if (isHard(c.weight)) {
        if (c.mode === 'notBefore' || c.mode === 'exactly') {
          for (const v of before) model.addBoolAnd([v.not()]);
        }
        if (c.mode === 'exactly') {
          model.addImplication(dayUsed, chosen);
        }
        if (c.mode === 'notAfter') {
          model.addBoolOr([dayUsed.not(), ...atOrBefore]);
        }
        return;
      }

      const viol = model.newBoolVar(`pstart_${index}_viol`);
      if (c.mode === 'notBefore') {
        linkOr(model, viol, before);
      } else if (c.mode === 'exactly') {
        const early = model.newBoolVar(`pstart_${index}_early`);
        linkOr(model, early, before);
        const late = model.newBoolVar(`pstart_${index}_late`);
        model.addImplication(late, dayUsed);
        model.addImplication(late, chosen.not());
        model.addBoolOr([late, dayUsed.not(), chosen]);
        linkOr(model, viol, [early, late]);
      } else {
        const covered = model.newBoolVar(`pstart_${index}_covered`);
        linkOr(model, covered, atOrBefore);
        model.addImplication(viol, dayUsed);
        model.addImplication(viol, covered.not());
        model.addBoolOr([viol, dayUsed.not(), covered]);
      }
      addExtra(
        boundSum(
          model,
          LinearExpr.sum([viol]) as LinearExpr,
          0,
          c.weight,
          `pstart_slack_${index}`,
          1,
        ),
      );
    },
  );

  return extra;
}
