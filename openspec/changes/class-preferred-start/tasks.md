## 1. Domain

- [x] 1.1 Add `studentsPreferredStartingHour` to `TimeConstraint`, Zod union (`mode` enum `exactly` | `notBefore` | `notAfter`, optional `studentsSetId`, required `hourId`), and verify a fixture with the new row parses and an old sample project still parses
- [x] 1.2 Register the type in `constraintMeta` (fields: class, hour, startMode; multi class; emptyEntityMeansAll) and verify the type appears in `CONSTRAINT_TYPES`
- [x] 1.3 Wire `constraintForm` / crud / list labels (one row per class, require one hour and a mode; `needsSlots` unchanged) and verify form tests for all three modes plus empty class = all

## 2. UI and i18n

- [x] 2.1 In the constraint dialog add a mode `<select>` (uk: Саме в цей урок / Не раніше / Не пізніше) and a single hour select for this type; verify uk+en strings exist and the type name is «Бажаний час початку занять класу»

## 3. Solver

- [x] 3.1 Extend `EncodingPlan` with preferred-start rows from countable occupancy (same explode as class gaps); hard included when `preferFeasibleFirst`, soft omitted then; verify encode tests for exactly / notBefore / notAfter and empty-day (no occupied keys still a valid instance)
- [x] 3.2 Apply the three modes in `applyHoursGaps.ts` (hard bool constraints; soft 0/1 slack) and verify TypeScript build; log a warning if the chosen hour is not countable
- [x] 3.3 Include preferred-start counts in the existing hours/gaps encode log line (or a sibling line) and verify the string in encode tests

## 4. Verify

- [x] 4.1 Run `npm test` and `npm run build` and verify both succeed
