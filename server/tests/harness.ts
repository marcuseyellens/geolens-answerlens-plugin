import assert from 'node:assert/strict';

type Fn = () => void | Promise<void>;
interface TestCase { name: string; fn: Fn }
interface Suite { name: string; tests: TestCase[]; before?: Fn; after?: Fn }

let current: Suite | null = null;
const suites: Suite[] = [];

export function describe(name: string, fn: () => void): void {
  const suite: Suite = { name, tests: [] };
  suites.push(suite);
  const prev = current;
  current = suite;
  try { fn(); } finally { current = prev; }
}

export interface TestFn {
  (name: string, fn: Fn): void;
  before(fn: Fn): void;
  after(fn: Fn): void;
}

export const test: TestFn = Object.assign(
  (name: string, fn: Fn) => { current?.tests.push({ name, fn }); },
  {
    before(fn: Fn) { if (current) current.before = fn; },
    after(fn: Fn) { if (current) current.after = fn; },
  },
);

export async function run(): Promise<void> {
  let passed = 0, failed = 0;
  for (const suite of suites) {
    console.log(`\n${suite.name}`);
    if (suite.before) await suite.before();
    for (const tc of suite.tests) {
      try {
        await tc.fn();
        console.log(`  ✓ ${tc.name}`);
        passed++;
      } catch (e) {
        failed++;
        console.error(`  ✗ ${tc.name}`);
        console.error(`    ${(e as Error).message}`);
        if (process.env.VERBOSE) console.error((e as Error).stack);
      }
    }
    if (suite.after) await suite.after();
  }
  console.log(`\n# pass ${passed}  # fail ${failed}`);
  if (failed > 0) process.exitCode = 1;
}

export { assert };
