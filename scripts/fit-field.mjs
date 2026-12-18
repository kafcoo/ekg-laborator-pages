import { readFileSync, writeFileSync } from "node:fs";
import {
  defaults,
  preset,
  electrodes,
  wave,
  dipoles,
  recoveryDelay,
} from "../src/sim/model.js";
import { groups as snapshots } from "../src/sim/ptbData.js";

const groups = snapshots.filter((r) => !r.holdout && r.projection === 0);
if (groups.length !== 6 || !process.argv[2])
  throw Error("node scripts/fit-field.mjs /path/to/field-input.json");
const sources = JSON.parse(
  readFileSync(new URL("../assets/sim/sources.json", import.meta.url)),
);
const models = groups.slice(0, 3).map((group) => {
  const config = { ...defaults, ...preset[group.idx] };
  const phases = [
    ["p", -160],
    ["v", 0],
  ];
  return phases.flatMap(([kind, t]) =>
    dipoles(sources, config, kind).map((dipole) => [
      dipole.s.slice(1, 4),
      dipole.v,
      Array.from({ length: 220 }, (_, i) =>
        wave(dipole, i * 2 - 140 - t, config, kind, 0, recoveryDelay(group.rr)),
      ),
    ]),
  );
});
writeFileSync(process.argv[2], JSON.stringify({ electrodes, groups, models }));
