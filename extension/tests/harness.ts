import assert from 'node:assert/strict';
type Fn = () => void | Promise<void>;
interface Case { name: string; fn: Fn }
interface Suite { name: string; cases: Case[] }
let current: Suite | null = null;
const suites: Suite[] = [];
export function describe(name: string, fn: () => void) {
  const s: Suite = { name, cases: [] }; suites.push(s);
  const prev = current; current = s;
  try { fn(); } finally { current = prev; }
}
export function test(name: string, fn: Fn) { current?.cases.push({ name, fn }); }
export async function run() {
  let pass = 0, fail = 0;
  for (const s of suites) {
    console.log(`\n${s.name}`);
    for (const c of s.cases) {
      try { await c.fn(); console.log(`  ✓ ${c.name}`); pass++; }
      catch (e) { fail++; console.error(`  ✗ ${c.name}\n    ${(e as Error).message}`); }
    }
  }
  console.log(`\n# pass ${pass}  # fail ${fail}`);
  if (fail) process.exitCode = 1;
}
export { assert };
