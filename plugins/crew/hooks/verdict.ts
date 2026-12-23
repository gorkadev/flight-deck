const RUNNERS = new RegExp(
  '\\b(vitest|jest|mocha|ava|pytest|unittest|rspec|phpunit|tox|playwright test|cypress run|node --test|claude plugin test'
  + '|(go|cargo|deno|dotnet|mvn|mix|swift|flutter|make|rake|gradlew?|npm|pnpm|yarn|bun)( run)? test)\\b',
)
const PASSED = [
  /\b[1-9]\d*\s+(tests?\s+)?(passed|passing|pass)\b/i,
  /\bpass\s+[1-9]/,
  /\b[1-9]\d* examples?, 0 failures/,
  /^ok\s+\S+/m,
  /^OK\b/m,
  /\bBUILD SUCCESS/,
]
const FAILED = [
  /\b[1-9]\d*\s+(tests?\s+)?(failed|failing|fail|failures?)\b/i,
  /\bfail\s+[1-9]/,
  /\b(Failures|Errors): [1-9]/,
  /^(--- )?FAIL(ED)?\b/m,
  /\bBUILD FAIL/,
]
const STYLES = /\u001b\[[\d;]*m/g

/**
 * How a test run went, by what it printed: a pipe hides the exit code of a failed one. Undefined when
 * the command runs no tests, or its output does not say.
 */
export function verdictOf (command: string, output: string): 'pass' | 'fail' | undefined {
  if (!RUNNERS.test(command)) return undefined
  const text = output.replace(STYLES, '')
  if (FAILED.some(sign => sign.test(text))) return 'fail'
  return PASSED.some(sign => sign.test(text)) ? 'pass' : undefined
}
