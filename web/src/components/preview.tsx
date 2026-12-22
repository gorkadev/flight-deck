import { useState } from "react"
import type { Dispatch, SetStateAction } from "react"
import {
  DashboardSpeed02Icon,
  GitBranchIcon,
  LaptopProgrammingIcon,
  PauseIcon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { PET_NAMES } from "@wingman/characters"
import type { Act } from "@wingman/pet"
import type { PetName } from "@wingman/../types"
import { Pet } from "@/components/pet"
import { Terminal } from "@/components/terminal"
import {
  Field,
  FieldGroup,
  FieldLabel,
  FieldTitle,
} from "@/components/ui/field"
import { Slider } from "@/components/ui/slider"
import { Switch } from "@/components/ui/switch"
import { ToggleGroup, ToggleGroupItem } from "@/components/ui/toggle-group"
import { cn } from "@/lib/utils"

const SWITCHES = [
  {
    key: "isWorking",
    label: "Claude is working",
    icon: LaptopProgrammingIcon,
  },
  { key: "isWorktree", label: "In a worktree", icon: GitBranchIcon },
  { key: "isPaused", label: "Freeze", icon: PauseIcon },
] as const

type Settings = {
  name: PetName
  isWorking: boolean
  isWorktree: boolean
  isPaused: boolean
  speed: number
}

function useSettings() {
  return useState<Settings>({
    name: "penguin",
    isWorking: false,
    isWorktree: false,
    isPaused: false,
    speed: 1,
  })
}

type PreviewProps = {
  settings: Settings
  request?: { id: number; act: Act }
  onAct?: (act: Act) => void
}

/** Both mods at work above a prompt. */
function Preview({ settings, request, onAct }: PreviewProps) {
  return (
    <Terminal
      branch={settings.isWorktree ? "feat/login" : "main"}
      isWorktree={settings.isWorktree}
      context="20%"
      pet={
        <Pet
          {...settings}
          request={request}
          onAct={onAct}
          className="cursor-pointer"
        />
      }
    />
  )
}

type ControlsProps = {
  settings: Settings
  onChange: Dispatch<SetStateAction<Settings>>
  className?: string
}

function Controls({ settings, onChange, className }: ControlsProps) {
  return (
    <FieldGroup className={cn("gap-5", className)}>
      <ToggleGroup
        aria-label="Pet"
        variant="outline"
        spacing={0}
        className="w-full"
        value={[settings.name]}
        onValueChange={(value) => {
          const name = PET_NAMES.find((known) => value.includes(known))
          if (name) onChange((last) => ({ ...last, name }))
        }}
      >
        {PET_NAMES.map((name) => (
          <ToggleGroupItem
            key={name}
            value={name}
            className="h-auto flex-1 flex-col gap-1 py-2 sm:h-14 sm:flex-row sm:py-0"
          >
            <span className="-mx-5 w-24 shrink-0" aria-hidden="true">
              <Pet name={name} loop="idle" />
            </span>
            {name}
          </ToggleGroupItem>
        ))}
      </ToggleGroup>
      {SWITCHES.map(({ key, label, icon }) => (
        <Field key={key} orientation="horizontal">
          <FieldLabel htmlFor={key}>
            <HugeiconsIcon icon={icon} className="size-4" />
            {label}
          </FieldLabel>
          <Switch
            id={key}
            className="ml-auto"
            checked={settings[key]}
            onCheckedChange={(checked) =>
              onChange((last) => ({ ...last, [key]: checked }))
            }
          />
        </Field>
      ))}
      <Field>
        <FieldTitle>
          <HugeiconsIcon icon={DashboardSpeed02Icon} className="size-4" />
          Speed
          <span className="ml-auto text-muted-foreground tabular-nums">
            {settings.speed}x
          </span>
        </FieldTitle>
        <Slider
          aria-label="Speed"
          min={0.25}
          max={2}
          step={0.25}
          value={[settings.speed]}
          onValueChange={(value) =>
            onChange((last) => ({
              ...last,
              speed: Array.isArray(value) ? value[0] : value,
            }))
          }
        />
      </Field>
    </FieldGroup>
  )
}

export { Controls, Preview, useSettings }
