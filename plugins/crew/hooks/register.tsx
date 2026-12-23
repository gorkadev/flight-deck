import { atom, read, update } from 'claude-code'
import type { EngineInterface, Register } from 'claude-code'

import type { Cue, PetName, Trick } from '../types'
import { PET_NAMES } from './characters'
import { REGION_COLUMNS, REGION_ROWS } from './pet'
import { isChristmas } from './season'
import { verdictOf } from './verdict'

const TRICKS: readonly Trick[] = [
  'walk', 'slide', 'fly', 'dance', 'type', 'coffee', 'celebrate', 'hop', 'oops', 'love', 'sleep',
  'pass', 'full', 'wait',
]
const LONG_TURN_MS = 20_000
/** Not in the list of tricks: they would not be much of a secret. */
const SECRETS: readonly Trick[] = ['secret', 'snowman']
const MIN_COLUMNS = 16
/** Percent of the context window from which there is little left. */
const CROWDED_AT = 75

const cue = atom({ plugin: 'crew', key: 'cue' } as const, null as Cue | null)
const isWorktree = atom({ plugin: 'crew', key: 'isWorktree' } as const, false)
const isCrowded = atom({ plugin: 'crew', key: 'isCrowded' } as const, false)
const isHidden = atom({ plugin: 'crew', key: 'isHidden' } as const, false)
const pet = atom({ plugin: 'crew', key: 'pet' } as const, 'penguin' as PetName)

async function play ($: EngineInterface, trick: Trick) {
  await update($, cue, last => ({ id: (last?.id ?? 0) + 1, trick }))
}

/** A trick someone asked for: he comes out for it, wherever he was. */
async function perform ($: EngineInterface, trick: Trick) {
  const isEntrance = await read($, isHidden)
  await update($, cue, last => ({ id: (last?.id ?? 0) + 1, trick, isAsked: true, isEntrance }))
  if (isEntrance) await update($, isHidden, () => false)
}

const petNamed = (name: unknown) => PET_NAMES.find(known => known === name)

/** The pet picked last, in this session or an earlier one. */
async function recallPet ($: EngineInterface) {
  const stored = petNamed(await $.store.get('pet').catch(() => undefined))
  if (stored !== undefined) await update($, pet, () => stored)
}

/** A linked worktree has a git dir of its own; the original checkout's is the common one. */
async function checkWorktree ($: EngineInterface) {
  const dirs = await $.process
    .run(['git', 'rev-parse', '--path-format=absolute', '--git-dir', '--git-common-dir'])
    .catch(() => undefined)
  const [gitDir, commonDir] = dirs?.exitCode === 0 ? dirs.stdout.trim().split('\n') : []
  const next = gitDir !== commonDir
  if (next !== (await read($, isWorktree))) await update($, isWorktree, () => next)
}

export const register: Register = on => {
  on('session.start', async ($, e, next) => {
    await $.command.register({
      name: 'crew',
      description: `Pick your pet (${PET_NAMES.join(', ')}), ask for a trick (${TRICKS.join(', ')}), or hide and show it`,
      argumentHint: '[pet | trick | hide | show]',
    })
    await Promise.all([checkWorktree($), recallPet($)])
    return next(e)
  })

  on('command.run', { command: 'crew' }, async ($, e) => {
    const asked = e.args.trim().toLowerCase()
    if (asked === 'hide') {
      await update($, isHidden, () => true)
      return { text: 'Crew: hidden for this session. Bring it back with /crew show' }
    }
    if (asked === 'show') {
      await perform($, 'hop')
      return { text: 'Crew: here again' }
    }

    const picked = petNamed(asked)
    if (picked !== undefined) {
      await update($, pet, () => picked)
      await perform($, 'hop')
      const isKept = await $.store.set('pet', picked).then(() => true, () => false)
      return { text: isKept ? `Crew: ${picked}` : `Crew: ${picked}, for this session only (it could not be saved)` }
    }

    const trick = asked === '' ? 'love' : [...TRICKS, ...SECRETS].find(name => name === asked)
    if (trick === undefined) return { text: `Pets: ${PET_NAMES.join(', ')}. Tricks: ${TRICKS.join(', ')}. Also: hide, show` }
    await perform($, trick)
    return { text: `Crew: ${trick}` }
  })

  on('tool.call', async ($, e, next) => {
    const answer = await next(e)
    if (answer.isError) await play($, 'oops')
    else if (e.tool === 'Bash') {
      const verdict = verdictOf(e.command, answer.text ?? '')
      if (verdict !== undefined) await play($, verdict === 'pass' ? 'pass' : 'oops')
    }
    return answer
  })

  on('session.measure', async ($, e, next) => {
    if (e.changed.includes('context')) {
      const isFull = (e.context.percent ?? 0) >= CROWDED_AT
      if (isFull !== (await read($, isCrowded))) {
        await update($, isCrowded, () => isFull)
        await play($, isFull ? 'full' : 'hop')
      }
    }
    return next(e)
  })

  on('turn.complete', async ($, e, next) => {
    if (e.agentId === undefined) {
      if (e.reason === 'answer') await play($, e.durationMs >= LONG_TURN_MS ? 'celebrate' : 'hop')
      else if (e.reason !== 'aborted') await play($, 'oops')
      await checkWorktree($)
    }
    return next(e)
  })

  // A cell of no width takes no room from the prompt; what floats from it stands on the band.
  on('ui.render', { component: 'BesidePrompt' }, async ($, e, next) => {
    const columns = Math.min(REGION_COLUMNS, e.props.floatColumns - 2)
    if (e.surface !== 'terminal' || columns < MIN_COLUMNS || e.props.floatRows < REGION_ROWS) return next(e)
    if (await read($, isHidden)) return next(e)

    const [lastCue, isLinked, isFull, name, now] = await Promise.all([
      read($, cue), read($, isWorktree), read($, isCrowded), read($, pet), $.clock.now(),
    ])
    const { Box, Client } = $.ui.resolve(e)
    return (
      <Box width={0}>
        <Box position="absolute" anchor="above" right={1}>
          <Client
            key="pet"
            module="./crew.tsx"
            width={columns}
            height={REGION_ROWS}
            props={{ pet: name, isWorking: e.props.isWorking, isWorktree: isLinked, isCrowded: isFull, isChristmas: isChristmas(now), cue: lastCue }}
          />
        </Box>
      </Box>
    )
  })
}
