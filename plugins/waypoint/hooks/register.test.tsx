import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'waypoint',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
    isCollapsed: false,
    isWorking: false,
    maxRows: 20,
    bodyColumns: 80,
    scroll: { offset: 0, bodyRows: 20 },
    view: {},
  },
} as const

const PRIMARY = '/repo/.git\n/repo/.git\n'
const LINKED = '/repo/.git/worktrees/x\n/repo/.git\n'

type Repo = { dirs: string; branch: string; sha?: string; isRepo?: boolean }

const BADGE_ROW = { type: 'Box', props: { key: 'waypoint' }, children: ['badge'] } as const
const OTHER_ROW = { plugin: 'other', tree: { type: 'Text', props: {}, children: ['other'] } } as const
const METER = {
  plugin: 'context-meter',
  tree: { type: 'Text', props: {}, children: ['context ~7%'] },
} as const
const WAYPOINT = { plugin: 'waypoint', tree: BADGE_ROW } as const

type Row = typeof OTHER_ROW | typeof METER | typeof WAYPOINT

/** The whole band, as the engine stacks these rows. */
function list (rows: readonly Row[], bodyColumns = 80) {
  return {
    plugin: 'waypoint',
    component: 'AbovePromptList',
    surface: 'terminal',
    props: { ...BAND.props, bodyColumns, rows },
  } as never
}

function world (on: On, initial: Repo) {
  const live = { repo: initial }
  const clock = mock.clock(on, { now: 0 })
  on('session.start', ($, e) => ({ cwd: e.cwd }))
  on('process.run', (_, e) => {
    const answer = (exitCode: number, stdout = '') => ({ value: { exitCode, stdout, stderr: '' } } as never)
    if (live.repo.isRepo === false) return answer(128)
    if (e.argv.includes('--git-common-dir')) return answer(0, live.repo.dirs)
    if (e.argv.includes('symbolic-ref')) {
      return live.repo.branch ? answer(0, `${live.repo.branch}\n`) : answer(1)
    }
    return answer(0, `${live.repo.sha ?? ''}\n`)
  })
  on('ui.render', { component: 'AbovePrompt' }, ($, e) => {
    const { Text } = $.ui.resolve(e)
    return <Text>engine</Text>
  })
  return { live, clock }
}

for (const surface of ['terminal', 'desktop'] as const) {
  test(`shows the branch on the original checkout (${surface})`, async ($, on) => {
    world(on, { dirs: PRIMARY, branch: 'master' })
    await $.session.start({ cwd: '/repo', surface, isInteractive: true })

    const ui = await $.ui.mount({ ...BAND, surface })

    expect((await ui.find({ type: 'Text', text: /master/ }))?.text).toBe('⎇ master · original')
    await ui.unmount()
  })
}

test('names a linked worktree', async ($, on) => {
  world(on, { dirs: LINKED, branch: 'feat/x' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /feat/ }))?.text).toBe('⎇ feat/x · worktree')
  await ui.unmount()
})

test('a detached HEAD shows its short commit', async ($, on) => {
  world(on, { dirs: PRIMARY, branch: '', sha: 'abc1234' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /abc1234/ }))?.text).toBe('⎇ abc1234 (detached) · original')
  await ui.unmount()
})

test('follows a branch change', async ($, on) => {
  const { live, clock } = world(on, { dirs: PRIMARY, branch: 'master' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  live.repo = { dirs: LINKED, branch: 'other' }
  await clock.advance(5000)

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  expect((await ui.find({ type: 'Text', text: /other/ }))?.text).toBe('⎇ other · worktree')
  await ui.unmount()
})

test('outside a repository it leaves the band alone', async ($, on) => {
  world(on, { dirs: '', branch: '', isRepo: false })
  await $.session.start({ cwd: '/tmp', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /⎇/ }))).toBeUndefined()
  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})

test('keeps what is already drawn in the band', async ($, on) => {
  world(on, { dirs: PRIMARY, branch: 'master' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })

  expect((await ui.find({ type: 'Text', text: /engine/ }))?.text).toBe('engine')
  await ui.unmount()
})

for (const [order, rows] of [
  ['after', [METER, OTHER_ROW, WAYPOINT]],
  ['before', [WAYPOINT, METER, OTHER_ROW]],
] as const) {
  test(`shares the context meter row when installed ${order} it`, async ($, on) => {
    world(on, { dirs: PRIMARY, branch: 'master' })
    await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

    const ui = await $.ui.mount(list(rows))

    // The meter goes last, so the badge laid over the bottom line lands on its row.
    const texts = (await ui.findAll({ type: 'Text' })).map(text => text.text)
    expect(texts).toEqual(['other', 'context ~7%', '⎇ master · original'])
    const badge = await ui.find({ type: 'Box', key: 'waypoint' })
    expect(badge?.text).toBe('⎇ master · original')
    expect(badge?.props).toMatchObject({ position: 'absolute', bottom: 0, left: 0 })
    await ui.unmount()
  })
}

for (const [reason, rows, columns] of [
  ['there is no context meter', [OTHER_ROW, WAYPOINT], 80],
  ['both do not fit on one line', [METER, WAYPOINT], 31],
] as const) {
  test(`keeps a row of its own when ${reason}`, async ($, on) => {
    world(on, { dirs: PRIMARY, branch: 'master' })
    await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

    const ui = await $.ui.mount(list(rows, columns))

    const badge = await ui.find({ type: 'Box', key: 'waypoint' })
    expect(badge?.text).toBe('badge')
    expect(badge?.props?.position).toBeUndefined()
    await ui.unmount()
  })
}

test('yields to a survey', async ($, on) => {
  world(on, { dirs: PRIMARY, branch: 'master' })
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({
    ...BAND,
    surface: 'terminal',
    props: { ...BAND.props, hasSurvey: true },
  })

  expect((await ui.find({ type: 'Text', text: /⎇/ }))).toBeUndefined()
  await ui.unmount()
})
