// Every program can be saved as ticket_tests.blood alongside the generated main.blood.
export const filename = 'ticket_tests.blood'
export const operators = ['<', '<='] as const
export type Operator = (typeof operators)[number]
export const actions = ['read', 'mut', 'move', 'clone'] as const
export type Access = (typeof actions)[number]
export const wiring = ['connected', 'needs', 'provide'] as const
export type Wiring = (typeof wiring)[number]
export const boundaries = [29, 30, 31] as const
export type Verdict = 'passed' | 'failed' | 'use_after_move' | 'service_wiring'
export type Program = { source: string; verdict: Verdict }

export function clock(minute: number) {
  return minute === 60 ? '10:00' : '09:' + String(minute).padStart(2, '0')
}

export function compare(minute: number, op: Operator) {
  const expected = minute < 30
  const actual = op === '<' ? minute < 30 : minute <= 30
  return { minute, expected, actual, matches: expected === actual }
}

export function transfer(minutes: readonly number[], op: Operator) {
  if (!minutes.length || minutes.some((n) => !Number.isInteger(n) || n < 0 || n > 60))
    throw new RangeError('Select one or more whole minutes from 0 to 60')
  const rows = minutes.map((n) => compare(n, op))
  const assertions = rows.map((r) => `    assert valid(${r.minute}) == ${r.expected}`).join('\n')
  const verdict: Verdict = rows.every((r) => r.matches) ? 'passed' : 'failed'
  const source = `namespace tram

fn valid(minutes: u64) -> bool {
    minutes ${op} 30
}

test "transfer" {
${assertions}
}
`
  return { source, verdict, rows }
}

export function ownership(action: Access): Program & { call: string } {
  const parameter = action === 'read' ? '' : action === 'mut' ? 'mut ' : 'move '
  const argument = action === 'clone' ? 'pass.clone()' : parameter + 'pass'
  const call = `scan(${argument})`
  const update = action === 'mut' ? '    ticket = "used"\n' : ''
  const source = `namespace tram

fn scan(${parameter}ticket: str) -> u64 {
${update}    ticket.len()
}

test "read again" {
    let pass = "09:00"
    let size = ${call}
    assert size == pass.len()
    assert size == ${action === 'mut' ? 4 : 5}
}
`
  return { source, call, verdict: action === 'move' ? 'use_after_move' : 'passed' }
}

export function service(minute: 29 | 30, missing: Wiring): Program {
  const needs = missing === 'needs' ? '' : ' needs { Minutes }'
  const assertion = `assert valid() == ${minute < 30}`
  const test =
    missing === 'provide'
      ? assertion
      : `provide { Fixed } {
        ${assertion}
    }`
  const source = `namespace tram

service Minutes {
    fn elapsed() -> u64
}

layer Fixed: Minutes {
    fn elapsed() -> u64 { ${minute} }
}

fn valid() -> bool${needs} {
    Minutes.elapsed() < 30
}

test "clock" {
    ${test}
}
`
  return { source, verdict: missing === 'connected' ? 'passed' : 'service_wiring' }
}
