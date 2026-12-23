import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

import type { PetProps } from '../types'
import { PET_NAMES, BODIES } from './characters'
import { carry, createPet, draw, drop, press, REGION_COLUMNS, REGION_ROWS, settle, start, step } from './pet'
import type { Act, Taken } from './pet'
import { PALETTE, SLIDE_WIDTH, SPRITE_WIDTH } from './sprites'
import { isChristmas } from './season'
import { verdictOf } from './verdict'
import { toRuns } from './crew'

const PROPS = {
  maxColumns: 40,
  floatRows: 8,
  floatColumns: 40,
  isWorking: false,
  view: {},
} as const

const SITE = { plugin: 'crew', surface: 'terminal', component: 'BesidePrompt', props: PROPS } as const

const COMMAND = {
  command: 'crew',
  origin: { kind: 'composer' },
  presentation: { isFullscreen: true, columns: 120 },
} as const

const RESTING: PetProps = { pet: 'penguin', isWorking: false, isWorktree: false, isCrowded: false, isChristmas: false, cue: null }
const WORKING: PetProps = { ...RESTING, isWorking: true }

function world (on: On, gitDir = '/repo/.git', store: Record<string, unknown> = {}) {
  mock.clock(on, { now: 0 })
  on('store.get', (_, e) => ({ value: store[e.key] }) as never)
  on('store.set', (_, e) => {
    store[e.key] = e.value
    return { value: undefined } as never
  })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('command.register', () => ({ value: undefined }) as never)
  on('process.run', () => ({ value: { exitCode: 0, stdout: `${gitDir}\n/repo/.git\n`, stderr: '' } }) as never)
  on('turn.complete', (_, e) => ({ text: e.answer }))
  return { store }
}

const SESSION = { cwd: '/repo', surface: 'terminal', isInteractive: true } as const

function newPet () {
  return createPet(REGION_COLUMNS, 0, () => 0.3)
}

function run (pet: ReturnType<typeof newPet>, props: PetProps, frames: number, taken: readonly Taken[] = []) {
  for (let i = 0; i < frames; i++) step(pet, props, REGION_COLUMNS, REGION_ROWS, taken)
}

test('stands above the prompt and moves on his own', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  await ui.resize({ in: 'pet', columns: REGION_COLUMNS, rows: REGION_ROWS })

  const before = JSON.stringify(await ui.drawn({ in: 'pet' }))
  expect(before).toMatch(/[▀▄█]/)
  await ui.advance(3000)
  expect(JSON.stringify(await ui.drawn({ in: 'pet' }))).not.toBe(before)
  await ui.unmount()
})

test('holds still for a viewer who asked for less motion', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  await ui.setMotionReduced(true)

  const before = JSON.stringify(await ui.drawn({ in: 'pet' }))
  await ui.advance(5000)
  expect(JSON.stringify(await ui.drawn({ in: 'pet' }))).toBe(before)
  await ui.unmount()
})

test('stays away where there is no room for him', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount({ ...SITE, props: { ...PROPS, floatRows: 4 } })

  expect(await ui.find({ type: 'Client' })).toBeUndefined()
  await ui.unmount()
})

test('wears a hard hat in a worktree', async ($, on) => {
  world(on, '/repo/.git/worktrees/x')
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)

  expect((await ui.find({ type: 'Client' }))?.props?.props).toMatchObject({ isWorktree: true })
  await ui.unmount()
})

for (const [durationMs, reason, trick] of [
  [60_000, 'answer', 'celebrate'],
  [2_000, 'answer', 'hop'],
  [2_000, 'error', 'oops'],
] as const) {
  test(`a turn that ends in ${reason} after ${durationMs / 1000}s: ${trick}`, async ($, on) => {
    world(on)
    await $.session.start(SESSION)
    await $.turn.complete({ answer: '', durationMs, isAborted: false, turnId: 't', reason })
    const ui = await $.ui.mount(SITE)

    expect((await ui.find({ type: 'Client' }))?.props?.props).toMatchObject({ cue: { trick } })
    await ui.unmount()
  })
}

test('works while Claude works and rests afterwards', () => {
  const pet = newPet()
  run(pet, WORKING, 2)
  expect(pet.act).toBe('type')
  run(pet, RESTING, 95)
  expect(pet.act).not.toBe('type')
})

test('reacts to a new cue once, whatever he was doing', () => {
  const pet = newPet()
  const props: PetProps = { ...WORKING, cue: { id: 1, trick: 'celebrate' } }
  run(pet, props, 1)
  expect(pet.act).toBe('celebrate')
  run(pet, props, 60)
  expect(pet.act).toBe('type')
})

test('nods off when nothing happens for a while', () => {
  const pet = newPet()
  run(pet, RESTING, 2000)
  expect(pet.act).toBe('sleep')
})

test('gets impatient a minute after a turn ends, but not before anything happened', () => {
  const actsIn = (cue: PetProps['cue']) => {
    const pet = newPet()
    const acts: Act[] = []
    for (let i = 0; i < 900; i++) {
      step(pet, { ...RESTING, cue }, REGION_COLUMNS, REGION_ROWS, [])
      if (pet.act === 'wait') {
        expect(i).toBeGreaterThan(599)
        acts.push(pet.act)
      }
    }
    return [...new Set(acts)]
  }
  expect(actsIn({ id: 1, trick: 'hop' })).toEqual(['wait'])
  expect(actsIn(null)).toEqual([])
})

test('spends its free time overwhelmed while the context is full', () => {
  const pet = newPet()
  const acts = new Set<Act>()
  for (let i = 0; i < 300; i++) {
    step(pet, { ...RESTING, isCrowded: true }, REGION_COLUMNS, REGION_ROWS, [])
    acts.add(pet.act)
  }
  expect(acts.has('full')).toBe(true)
})

test('has a secret, seldom and only with nothing else to do', () => {
  const nextAct = (chance: number, props: PetProps) => {
    const pet = createPet(REGION_COLUMNS, 0, () => chance)
    run(pet, props, 40)
    return pet.act
  }
  expect(nextAct(0.005, RESTING)).toBe('secret')
  expect(nextAct(0.02, RESTING)).not.toBe('secret')
  expect(nextAct(0.005, WORKING)).toBe('type')
  // Between the two odds: only at Christmas.
  expect(nextAct(0.015, { ...RESTING, isChristmas: true })).toBe('snowman')
  expect(nextAct(0.015, { ...WORKING, isChristmas: true })).toBe('type')
})

for (const [day, expected] of [
  ['2026-11-30', false], ['2026-12-01', true], ['2026-12-25', true], ['2027-01-06', true], ['2027-01-07', false], ['2027-07-06', false],
] as const) {
  test(`${day} is ${expected ? '' : 'not '}Christmas`, () => {
    expect(isChristmas(new Date(`${day}T12:00:00`).getTime())).toBe(expected)
  })
}

test('steps aside from text, also while working', () => {
  const pet = newPet()
  const taken = [{ x: 18, y: 6, columns: 16, rows: 1 }]
  run(pet, WORKING, 60, taken)
  expect(pet.x + 11).toBeLessThanOrEqual(18)
  expect(pet.act).toBe('type')
})

const EVERYWHERE: Taken[] = [{ x: 0, y: 0, columns: REGION_COLUMNS, rows: REGION_ROWS }]
/** Rows of pixels with something in them. */
const heightOf = (pet: ReturnType<typeof newPet>) =>
  draw(pet, RESTING, REGION_COLUMNS, REGION_ROWS).filter(row => row.some(pixel => pixel !== undefined)).length

for (const isStill of [false, true]) {
  test(`a click ducks him until the next one${isStill ? ', also with less motion' : ''}`, () => {
    const pet = newPet()
    const wait = (frames: number, props = RESTING) => {
      if (!isStill) return run(pet, props, frames)
      for (let i = 0; i < frames; i++) settle(pet, REGION_COLUMNS, REGION_ROWS, [], true)
    }
    const standing = heightOf(pet)
    press(pet, REGION_COLUMNS)
    wait(20)
    expect(heightOf(pet)).toBe(4)
    // Nothing that happens in the session brings him up.
    wait(300, { ...WORKING, cue: { id: 1, trick: 'celebrate' } })
    expect(heightOf(pet)).toBe(4)

    press(pet, REGION_COLUMNS)
    wait(20)
    expect(pet.isDown).toBe(false)
    expect(heightOf(pet)).toBeGreaterThan(standing - 3)
  })
}

test('a double click makes him show off, standing or ducked', () => {
  const pet = newPet()
  for (const isDown of [false, true]) {
    if (isDown) {
      press(pet, REGION_COLUMNS)
      run(pet, RESTING, 20)
      expect(pet.isDown).toBe(true)
    }
    press(pet, REGION_COLUMNS)
    run(pet, RESTING, 1)
    press(pet, REGION_COLUMNS)
    expect(pet.act).toBe('fly')
    run(pet, RESTING, 10)
    expect(pet.act).toBe('fly')
    expect(pet.isDown).toBe(false)
    run(pet, RESTING, 60)
  }
})

test('ducks when he covers text and has nowhere to go, and comes back once it is gone', () => {
  const pet = newPet()
  run(pet, WORKING, 10, EVERYWHERE)
  expect(pet.isDown).toBe(false)
  run(pet, WORKING, 30, EVERYWHERE)
  expect(heightOf(pet)).toBe(4)
  run(pet, WORKING, 3)
  expect(pet.isDown).toBe(true)
  run(pet, WORKING, 30)
  expect(pet.isDown).toBe(false)
  expect(pet.act).toBe('type')
})

for (const pet of PET_NAMES) {
  for (const isWorktree of [false, true]) {
    test(`${pet} ducks as low as any other${isWorktree ? ', hard hat and all' : ''}`, () => {
      const props = { ...RESTING, pet, isWorktree }
      const ducked = newPet()
      press(ducked, REGION_COLUMNS)
      run(ducked, props, 20)
      const heights = new Set<number>()
      for (const act of ['idle', 'walk'] as const) {
        start(ducked, act, REGION_COLUMNS)
        for (ducked.t = 0; ducked.t < 60; ducked.t++) {
          const top = draw(ducked, props, REGION_COLUMNS, REGION_ROWS).findIndex(row => row.some(pixel => pixel !== undefined))
          heights.add(REGION_ROWS * 2 - top)
        }
      }
      expect([...heights]).toEqual([4])
    })
  }
}

test('a long trick does not keep him over text', () => {
  const pet = newPet()
  start(pet, 'snowman', REGION_COLUMNS)
  run(pet, RESTING, 30, EVERYWHERE)
  expect(pet.isDown).toBe(true)
})

test('comes up over text when asked, and stays up while it is there', () => {
  const clicked = newPet()
  run(clicked, RESTING, 40, EVERYWHERE)
  press(clicked, REGION_COLUMNS)
  run(clicked, RESTING, 100, EVERYWHERE)
  expect(clicked.isDown).toBe(false)

  const asked = newPet()
  run(asked, RESTING, 40, EVERYWHERE)
  run(asked, { ...RESTING, cue: { id: 1, trick: 'dance', isAsked: true } }, 30, EVERYWHERE)
  expect(asked.isDown).toBe(false)
  expect(asked.act).toBe('dance')
})

test('hears clicks on himself only', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  await ui.resize({ in: 'pet', columns: REGION_COLUMNS, rows: REGION_ROWS })
  await ui.setMotionReduced(true)
  const drawn = async () => JSON.stringify(await ui.drawn({ in: 'pet' }))
  const standing = await drawn()

  const click = async (x: number, y: number) => {
    await ui.pointer({ type: 'down', x, y, button: 'left' })
    await ui.pointer({ type: 'up', x, y, button: 'left' })
    await ui.advance(1000)
  }
  await click(2, 6)
  await click(26, 0)
  expect(await drawn()).toBe(standing)
  await click(26, 5)
  const ducked = await drawn()
  expect(ducked).not.toBe(standing)
  await click(26, 5)
  expect(await drawn()).toBe(ducked)
  await click(26, 7)
  expect(await drawn()).toBe(standing)
  await ui.unmount()
})

test('is dragged along his ledge, and no click comes of it', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  await ui.resize({ in: 'pet', columns: REGION_COLUMNS, rows: REGION_ROWS })
  await ui.setMotionReduced(true)
  const drawn = async () => JSON.stringify(await ui.drawn({ in: 'pet' }))
  const point = async (type: 'down' | 'move' | 'up', x: number, y = 6) => {
    await ui.pointer({ type, x, y, button: 'left' })
    await ui.advance(1000)
    return drawn()
  }
  const atHome = await drawn()

  // Up and down is no way to go.
  await point('down', 26)
  expect(await point('move', 26, 2)).toBe(atHome)
  const held = await point('move', 16)
  expect(held).not.toBe(atHome)
  // The ledge ends before the pointer does.
  const atTheEnd = await point('move', -5)
  expect(atTheEnd).not.toBe(held)
  expect(await point('move', -40)).toBe(atTheEnd)
  // He looks where he is taken, so the last step is to the left, as he stood.
  await point('move', 27)
  await point('move', 26)
  expect(await point('up', 26)).toBe(atHome)
  // Let go of, he no longer follows.
  expect(await point('move', 10)).toBe(atHome)
  await ui.unmount()
})

test('kicks about while he is held, over text or not', () => {
  const pet = newPet()
  carry(pet, pet.x - 9, REGION_COLUMNS)
  const frames = new Set<string>()
  for (let i = 0; i < 40; i++) {
    run(pet, { ...WORKING, cue: { id: 1, trick: 'dance' } }, 1, EVERYWHERE)
    frames.add(JSON.stringify(draw(pet, RESTING, REGION_COLUMNS, REGION_ROWS)))
  }
  expect(pet.x).toBe(newPet().x - 9)
  expect(pet.isDown).toBe(false)
  expect(frames.size).toBeGreaterThan(1)
  drop(pet, REGION_COLUMNS)
  run(pet, WORKING, 2)
  expect(pet.act).toBe('type')
})

test('/crew hide puts him away until he is asked for again', async ($, on) => {
  world(on)
  await $.session.start(SESSION)
  const petIn = async () => {
    const ui = await $.ui.mount(SITE)
    const found = await ui.find({ type: 'Client' })
    await ui.unmount()
    return found?.props?.props
  }
  for (const [args, props] of [
    ['show', { cue: { trick: 'hop', isAsked: true, isEntrance: true } }],
    ['fly', { cue: { trick: 'fly', isAsked: true, isEntrance: true } }],
    ['slash', { pet: 'slash' }],
  ] as const) {
    expect((await $.command.run({ ...COMMAND, args: 'hide' })).text).toContain('/crew show')
    expect(await petIn()).toBe(undefined)
    await $.command.run({ ...COMMAND, args })
    expect(await petIn()).toMatchObject(props)
  }
})

test('covers the text he cannot avoid, and lets none through his gaps', () => {
  const row = (art: string) => [...art].map(pixel => (pixel === '.' ? undefined : pixel))
  const drawn = toRuns([row('...W..W....W..'), row('...W..W....W..')]).map(line => line.map(run => run.text).join(''))
  // A plain space is see-through, a no-break space is not.
  expect(drawn).toEqual(['  _█__█_  _█_ '.replaceAll('_', '\u00a0')])
})

test('starts with the penguin, and with the pet picked last after that', async ($, on) => {
  world(on, '/repo/.git', { pet: 'slash' })
  const before = await $.ui.mount(SITE)
  expect((await before.find({ type: 'Client' }))?.props?.props).toMatchObject({ pet: 'penguin' })
  await before.unmount()

  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  expect((await ui.find({ type: 'Client' }))?.props?.props).toMatchObject({ pet: 'slash' })
  await ui.unmount()
})

test('/crew swaps the pet and remembers it', async ($, on) => {
  const { store } = world(on)
  await $.session.start(SESSION)
  await $.command.run({ ...COMMAND, args: 'slash' })

  const ui = await $.ui.mount(SITE)
  expect((await ui.find({ type: 'Client' }))?.props?.props).toMatchObject({ pet: 'slash', cue: { trick: 'hop' } })
  await ui.unmount()
  expect(store).toEqual({ pet: 'slash' })
})

test('/crew still plays tricks and lists what it knows', async ($, on) => {
  world(on)
  await $.session.start(SESSION)

  expect((await $.command.run({ ...COMMAND, args: 'fly' })).text).toBe('Crew: fly')
  expect((await $.command.run({ ...COMMAND, args: 'secret' })).text).toBe('Crew: secret')
  expect((await $.command.run({ ...COMMAND, args: 'snowman' })).text).toBe('Crew: snowman')
  const help = (await $.command.run({ ...COMMAND, args: 'nope' })).text
  expect(help).toContain('slash')
  expect(help).toContain('fly')
  expect(help).not.toContain('secret')
  expect(help).not.toContain('snowman')
})

for (const [name, art] of Object.entries(BODIES)) {
  test(`${name} is drawn on the shared frame, in known colors`, () => {
    const { hat, flyingHat, eyes, torso, feet } = art
    const sliding = 'sliding' in art ? art.sliding : []
    const upright = [...hat, ...flyingHat, ...Object.values(eyes).flat(), ...torso, ...Object.values(feet)]
    expect(upright.every(line => line.length === SPRITE_WIDTH)).toBe(true)
    expect(sliding.every(line => line.length === SLIDE_WIDTH)).toBe(true)
    expect([hat, flyingHat, ...Object.values(eyes)].every(part => part.length === 3)).toBe(true)
    expect(torso.length).toBe(5)
    expect([...upright, ...sliding].join('').replaceAll('.', '').split('').every(color => color in PALETTE)).toBe(true)
  })
}

const ACTS: readonly Act[] = [
  'idle', 'walk', 'slide', 'fly', 'dance', 'type', 'coffee', 'celebrate', 'hop', 'oops', 'love', 'sleep',
  'pass', 'full', 'wait',
]

/** Every frame of an act from start to end, as text. */
function film (name: PetProps['pet'], act: Act, isWorktree = false) {
  const pet = { ...newPet(), x: 12 }
  const props = { ...RESTING, pet: name, isWorktree }
  const frames: string[] = []
  start(pet, act, REGION_COLUMNS)
  do {
    const pixels = draw(pet, props, REGION_COLUMNS, REGION_ROWS)
    frames.push(pixels.map(row => row.map(color => color ?? '.').join('')).join('\n'))
    step(pet, props, REGION_COLUMNS, REGION_ROWS, [])
  } while (pet.t > 0)
  return frames
}

for (const name of PET_NAMES) {
  test(`${name} has its own way of doing every trick, in known colors`, () => {
    const films = ACTS.map(act => film(name, act))
    expect(new Set(films.map(frames => frames.join())).size).toBe(ACTS.length)
    for (const frames of films) {
      expect(new Set(frames).size).toBeGreaterThan(1)
      expect([...new Set(frames.join('').replace(/[.\n]/g, ''))].filter(color => !(color in PALETTE))).toEqual([])
      expect(frames.every(frame => /[^.\n]/.test(frame))).toBe(true)
    }
    expect(film(name, 'idle', true)).not.toEqual(film(name, 'idle'))
  })
}

for (const name of PET_NAMES) for (const act of ['secret', 'snowman'] as const) {
  test(`${name} takes its time with its ${act}, and is back in its place at the end`, () => {
    const frames = film(name, act)
    expect(frames.length).toBeGreaterThan(150)
    expect(new Set(frames).size).toBeGreaterThan(40)
    expect([...new Set(frames.join('').replace(/[.\n]/g, ''))].filter(color => !(color in PALETTE))).toEqual([])
    const columns = frames.at(-1)!.split('\n').flatMap(row => [...row].flatMap((color, x) => (color === '.' ? [] : [x])))
    expect(columns.filter(x => x >= 12 && x < 12 + SPRITE_WIDTH).length).toBeGreaterThan(60)
  })
}

test('every pet builds the same snowman and ends it its own way', () => {
  const endings = PET_NAMES.map(name => film(name, 'snowman').slice(92, 176).join())
  expect(new Set(endings).size).toBe(PET_NAMES.length)
})

for (const [command, output, verdict] of [
  ['npx vitest run', ' \u001b[2m Tests \u001b[22m \u001b[32m7 passed\u001b[39m (7)', 'pass'],
  ['bun test', ' 20 pass\n 0 fail', 'pass'],
  ['go test ./...', 'ok  \texample.com/a\t0.1s', 'pass'],
  ['cargo test', 'test result: ok. 5 passed; 0 failed; 0 ignored', 'pass'],
  ['pytest -q | tail -3', '1 failed, 4 passed in 0.2s', 'fail'],
  ['npm test', '# pass 3\n# fail 1', 'fail'],
  ['npm test', 'Command running in background with ID: b1', undefined],
  ['cat notes.txt', '7 passed', undefined],
] as const) {
  test(`a run of ${command} that prints ${JSON.stringify(output)}: ${verdict}`, () => {
    expect(verdictOf(command, output)).toBe(verdict)
  })
}

test('tells apart tests that passed, tests that failed behind a pipe, and other commands', async ($, on) => {
  let output = ''
  on('tool.call', () => ({ result: {}, text: output }) as never)
  world(on)
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  const cueAfter = async (command: string, text: string) => {
    output = text
    await $.tool.call({ tool: 'Bash', command, description: 'x' })
    return ((await ui.find({ type: 'Client' }))?.props?.props as PetProps).cue
  }

  expect(await cueAfter('ls', '3 passed')).toBe(null)
  expect(await cueAfter('npm test', '3 passed')).toMatchObject({ trick: 'pass' })
  expect(await cueAfter('npm test | tail', '1 failed, 2 passed')).toMatchObject({ trick: 'oops' })
  await ui.unmount()
})

test('gets overwhelmed when the context fills up, and over it when there is room again', async ($, on) => {
  world(on)
  on('session.measure', (_, e) => ({ changed: e.changed }))
  await $.session.start(SESSION)
  const ui = await $.ui.mount(SITE)
  const propsAt = async (percent?: number) => {
    await $.session.measure({ context: { window: 200_000, percent }, rateLimits: [], changed: ['context'] })
    return (await ui.find({ type: 'Client' }))?.props?.props
  }

  expect(await propsAt(74)).toMatchObject({ isCrowded: false, cue: null })
  expect(await propsAt(75)).toMatchObject({ isCrowded: true, cue: { id: 1, trick: 'full' } })
  expect(await propsAt(80)).toMatchObject({ isCrowded: true, cue: { id: 1 } })
  expect(await propsAt()).toMatchObject({ isCrowded: false, cue: { id: 2, trick: 'hop' } })
  await ui.unmount()
})
