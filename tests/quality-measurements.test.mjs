import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { test } from "node:test";
import ts from "typescript";

const source = new URL("./helpers/quality-measurements.ts", import.meta.url);
const compiled = ts.transpileModule(readFileSync(source, "utf8"), {
  compilerOptions: { target: ts.ScriptTarget.ES2017, module: ts.ModuleKind.CommonJS },
}).outputText;
const measurementModule = { exports: {} };
new Function("require", "module", "exports", compiled)(createRequire(source), measurementModule, measurementModule.exports);
const { allFontsLoaded, rangesStayWithin, overlappingPairs } = measurementModule.exports;

test("quality controls reject their synthetic false cases", () => {
  assert.equal(allFontsLoaded([{ loaded: true }, { loaded: false }]), false, "an absent heading font must fail");
  assert.equal(rangesStayWithin({ section: { min: 400, max: 402 } }, 1), false, "a changing section height must fail");
  assert.deepEqual(overlappingPairs([
    { label: "header logo", box: { left: 0, right: 100, top: 0, bottom: 40 } },
    { label: "header action", box: { left: 90, right: 180, top: 0, bottom: 40 } },
  ]), ["header logo / header action: 10.00 × 40.00px"], "overlapping header text must fail");
});
