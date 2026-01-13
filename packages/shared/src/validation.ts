export function assert(condition: unknown, message: string): asserts condition {
  if (!condition) {
    throw new Error(message);
  }
}

export function assertNonEmptyString(value: unknown, name: string): asserts value is string {
  assert(typeof value === 'string' && value.trim().length > 0, `${name} must be a non-empty string`);
}
