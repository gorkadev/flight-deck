import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderElement, RenderNode, Timer } from 'claude-code'

import type { Place } from '../types'

const SYNC_MS = 3000
const METER_ROW = 'context-meter'

const place = atom({ plugin: 'waypoint', key: 'place' } as const, null as Place)

// One check at a time: a tick that comes while one runs leaves it be.
let isChecking = false
let lastPlace: Place = null
let timer: Timer | undefined

/** The branch, or the short commit on a detached HEAD; empty when neither can be read. */
async function readBranch ($: EngineInterface) {
  const symbolic = await $.process.run(['git', 'symbolic-ref', '--short', '-q', 'HEAD'])
  if (symbolic.exitCode === 0) return symbolic.stdout.trim()

  const commit = await $.process.run(['git', 'rev-parse', '--short', 'HEAD'])
  const sha = commit.exitCode === 0 ? commit.stdout.trim() : ''
  return sha === '' ? '' : `${sha} (detached)`
}

/** A linked worktree has a git dir of its own; the original checkout's is the common one. */
async function readPlace ($: EngineInterface): Promise<Place> {
  const dirs = await $.process.run([
    'git',
    'rev-parse',
    '--path-format=absolute',
    '--git-dir',
    '--git-common-dir',
  ])
  if (dirs.exitCode !== 0) return null

  const [gitDir, commonDir] = dirs.stdout.trim().split('\n')
  const branch = await readBranch($)
  return branch === '' ? null : { branch, isWorktree: gitDir !== commonDir }
}

/** Writes the place when it differs from the one shown (an equal write would redraw for nothing). */
async function sync ($: EngineInterface) {
  if (isChecking) return

  isChecking = true
  try {
    const next = await readPlace($).catch(() => null)
    if (next?.branch === lastPlace?.branch && next?.isWorktree === lastPlace?.isWorktree) return
    lastPlace = next
    await update($, place, () => next)
  } finally {
    isChecking = false
  }
}

/** The tree with the badge at the left of context-meter's row; undefined when no such row is drawn. */
function withinMeterRow (node: RenderNode | undefined, badge: RenderNode): RenderElement | undefined {
  if (typeof node !== 'object' || node === null || node.type !== 'Box') return undefined

  const children = node.children ?? []
  if (node.props?.key === METER_ROW) {
    return {
      ...node,
      props: { ...node.props, justifyContent: 'space-between' },
      children: [badge, ...children],
    }
  }

  for (const [index, child] of children.entries()) {
    const merged = withinMeterRow(child, badge)
    if (merged !== undefined) {
      return { ...node, children: children.map((item, at) => (at === index ? merged : item)) }
    }
  }
  return undefined
}

export const register: Register = on => {
  isChecking = false
  lastPlace = null
  timer?.cancel()
  timer = undefined

  on('session.start', async ($, e, next) => {
    timer?.cancel()
    isChecking = false
    lastPlace = null
    await update($, place, () => null)
    await sync($)
    timer = $.clock.every(SYNC_MS, () => sync($))
    return next(e)
  })

  on('session.end', ($, e, next) => {
    timer?.cancel()
    timer = undefined
    return next(e)
  })

  // At the left of context-meter's row, or on a row of its own when that row is not drawn.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const [current, beneath] = await Promise.all([read($, place), next(e)])
    if (current === null) return beneath

    const { Box, Text } = $.ui.resolve(e)
    const badge = (
      <Text color={current.isWorktree ? 'success' : undefined} dimColor={!current.isWorktree}>
        ⎇ {current.branch} · {current.isWorktree ? 'worktree' : 'original'}
      </Text>
    )

    return (
      withinMeterRow(beneath, badge) ?? (
        <Box flexDirection="column">
          {beneath}
          <Box key="waypoint">{badge}</Box>
        </Box>
      )
    )
  })
}
