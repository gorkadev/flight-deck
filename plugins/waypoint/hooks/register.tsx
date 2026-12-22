import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register, RenderNode, Timer } from 'claude-code'

import type { Place } from '../types'

const SYNC_MS = 3000
const METER = 'context-meter'
const MIN_GAP = 2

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

function label (current: NonNullable<Place>) {
  return `⎇ ${current.branch} · ${current.isWorktree ? 'worktree' : 'original'}`
}

/** All the text a tree draws, to tell how wide a one-line row is. */
function textOf (node: RenderNode | undefined): string {
  if (typeof node === 'string') return node
  if (typeof node !== 'object' || node === null || !('children' in node)) return ''
  return (node.children ?? []).map(textOf).join('')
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

  // A row of its own; the band's arrangement below moves it onto context-meter's when it can.
  on('ui.render', { component: 'AbovePrompt' }, async ($, e, next) => {
    if (e.props.hasSurvey) return next(e)
    const [current, beneath] = await Promise.all([read($, place), next(e)])
    if (current === null) return beneath

    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        {beneath}
        <Box key="waypoint">
          <Text color={current.isWorktree ? 'success' : undefined} dimColor={!current.isWorktree}>
            {label(current)}
          </Text>
        </Box>
      </Box>
    )
  })

  // The engine stacks one row per plugin, so sharing a line means giving up our row, putting
  // context-meter's last and laying the badge over the empty left end of that bottom line.
  on('ui.render', { component: 'AbovePromptList' }, async ($, e, next) => {
    const { rows, bodyColumns, hasSurvey } = e.props
    const meter = rows.find(row => row.plugin === METER)
    const hasOwnRow = rows.some(row => row.plugin === 'waypoint')
    const current = await read($, place)
    if (hasSurvey || meter === undefined || !hasOwnRow || current === null) return next(e)

    const text = label(current)
    if (text.length + MIN_GAP + textOf(meter.tree).length > bodyColumns) return next(e)

    const others = rows.filter(row => row !== meter && row.plugin !== 'waypoint')
    const beneath = await next({ ...e, props: { ...e.props, rows: [...others, meter] } })
    const { Box, Text } = $.ui.resolve(e)
    return (
      <Box flexDirection="column">
        {beneath}
        <Box key="waypoint" position="absolute" bottom={0} left={0}>
          <Text color={current.isWorktree ? 'success' : undefined} dimColor={!current.isWorktree}>
            {text}
          </Text>
        </Box>
      </Box>
    )
  })
}
