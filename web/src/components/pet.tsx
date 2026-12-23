import { useEffect, useRef } from "react"
import {
  createPet,
  draw,
  FRAME_MS,
  isOnPet,
  press,
  REGION_COLUMNS,
  REGION_ROWS,
  start,
  step,
} from "@crew/pet"
import type { Act } from "@crew/pet"
import type { PetName } from "@crew/../types"
import { isChristmas } from "@crew/season"
import { PALETTE, SPRITE_WIDTH } from "@crew/sprites"
import { cn } from "@/lib/utils"

type PetProps = {
  name?: PetName
  isWorking?: boolean
  isWorktree?: boolean
  isPaused?: boolean
  speed?: number
  /** Plays this one act over and over, in the middle. */
  loop?: Act
  /** A new `id` makes him do the act. */
  request?: { id: number; act: Act }
  onAct?: (act: Act) => void
  className?: string
}

function Pet({ className, ...props }: PetProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const latest = useRef(props)
  const pressRef = useRef<(column: number, row: number) => void>(undefined)

  useEffect(() => {
    latest.current = props
  })

  useEffect(() => {
    const context = canvasRef.current?.getContext("2d")
    if (!context) return

    const stillness = window.matchMedia("(prefers-reduced-motion: reduce)")
    const pet = createPet(REGION_COLUMNS, 0)
    const { loop } = latest.current
    let lastRequest = latest.current.request?.id
    let lastAct: Act | undefined
    let lastFrame = 0
    let handle = 0

    const replay = (act: Act) => {
      pet.quiet = 0
      if (act !== "walk" && act !== "slide") {
        pet.x = Math.round((REGION_COLUMNS - SPRITE_WIDTH) / 2)
      }
      start(pet, act, REGION_COLUMNS)
    }
    if (loop) {
      replay(loop)
      // A telling frame for anyone who asked for no motion.
      if (stillness.matches) pet.t = 14
    }
    pressRef.current = (column, row) => {
      if (!loop && isOnPet(pet, column, row, REGION_ROWS)) {
        press(pet, REGION_COLUMNS)
      }
    }

    const paint = (now: number) => {
      handle = requestAnimationFrame(paint)
      const { name, isWorking, isWorktree, isPaused, speed, request, onAct } =
        latest.current
      const petProps = {
        pet: name ?? "penguin",
        isWorking: isWorking ?? false,
        isWorktree: isWorktree ?? false,
        isCrowded: false,
        isChristmas: isChristmas(Date.now()),
        cue: null,
      }

      if (request && request.id !== lastRequest) {
        lastRequest = request.id
        pet.quiet = 0
        pet.wish = "up"
        start(pet, request.act, REGION_COLUMNS)
      }
      const isDue = now - lastFrame >= FRAME_MS / (speed ?? 1)
      if (isDue && !isPaused && !stillness.matches) {
        lastFrame = now
        step(pet, petProps, REGION_COLUMNS, REGION_ROWS, [])
        if (loop && (pet.act !== loop || pet.t === 0)) replay(loop)
      }

      context.clearRect(0, 0, REGION_COLUMNS, REGION_ROWS * 2)
      draw(pet, petProps, REGION_COLUMNS, REGION_ROWS).forEach((row, y) =>
        row.forEach((color, x) => {
          if (color === undefined) return
          context.fillStyle = PALETTE[color]
          context.fillRect(x, y, 1, 1)
        })
      )
      if (pet.act !== lastAct) {
        lastAct = pet.act
        onAct?.(pet.act)
      }
    }
    handle = requestAnimationFrame(paint)
    return () => cancelAnimationFrame(handle)
  }, [])

  return (
    <canvas
      ref={canvasRef}
      width={REGION_COLUMNS}
      height={REGION_ROWS * 2}
      aria-hidden="true"
      onClick={(event) => {
        const { left, top, width, height } =
          event.currentTarget.getBoundingClientRect()
        pressRef.current?.(
          ((event.clientX - left) / width) * REGION_COLUMNS,
          ((event.clientY - top) / height) * REGION_ROWS
        )
      }}
      className={cn("block w-full [image-rendering:pixelated]", className)}
    />
  )
}

export { Pet }
