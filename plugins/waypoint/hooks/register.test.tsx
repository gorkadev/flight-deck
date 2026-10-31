import { expect, mock, test } from 'claude-code/testing'
import type { On } from 'claude-code'

const BAND = {
  plugin: 'waypoint',
  component: 'AbovePrompt',
  props: {
    hasSurvey: false,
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

function world (on: On, initial: Repo, hasMeter = false) {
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
  on('ui.render', ($, e) => {
    const { Box, Text } = $.ui.resolve(e)
    if (!hasMeter) return <Text>engine</Text>
    return (
      <Box flexDirection="column">
        <Box key="context-meter" width={80} justifyContent="flex-end">
          <Text>context 20%</Text>
        </Box>
      </Box>
    )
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

test('shares the context meter row when there is one', async ($, on) => {
  world(on, { dirs: PRIMARY, branch: 'master' }, true)
  await $.session.start({ cwd: '/repo', surface: 'terminal', isInteractive: true })

  const ui = await $.ui.mount({ ...BAND, surface: 'terminal' })
  const row = await ui.find({ type: 'Box', key: 'context-meter' })

  expect(row?.text).toContain('⎇ master · original')
  expect(row?.text).toContain('context 20%')
  expect(row?.props?.justifyContent).toBe('space-between')
  expect(await ui.find({ type: 'Box', key: 'waypoint' })).toBeUndefined()
  await ui.unmount()
})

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
