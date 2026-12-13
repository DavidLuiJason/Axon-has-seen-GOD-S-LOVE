// The few test words the Games contract tests use, on Node's own assert: AXON ships no vitest.
import assert from 'node:assert/strict';

export function describe(name: string, body: () => void): void {
  console.log(`-- ${name}`);
  body();
}

export function it(name: string, body: () => void): void {
  body();
  console.log(`  OK: ${name}`);
}

export function expect(actual: unknown, message?: string) {
  return {
    toBe: (expected: unknown): void => assert.equal(actual, expected, message),
    toBeDefined: (): void => assert.notEqual(actual, undefined, message),
    toBeGreaterThan: (limit: number): void => assert.ok((actual as number) > limit, message ?? `${actual} is not greater than ${limit}`),
    toBeGreaterThanOrEqual: (limit: number): void => assert.ok((actual as number) >= limit, message ?? `${actual} is below ${limit}`),
    toHaveLength: (length: number): void => assert.equal((actual as { length: number }).length, length, message),
  };
}
