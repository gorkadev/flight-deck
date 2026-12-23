import { useState } from "react"
import type { Act } from "@crew/pet"
import { Pet } from "@/components/pet"
import { Controls, Preview, useSettings } from "@/components/preview"
import { Button } from "@/components/ui/button"
import { cn } from "@/lib/utils"

type Trick = { act: Act; when: string }

const TRICKS: readonly Trick[] = [
  { act: "type", when: "Claude is working" },
  { act: "coffee", when: "On a long task" },
  { act: "celebrate", when: "A long turn lands" },
  { act: "hop", when: "A quick turn lands" },
  { act: "oops", when: "Something fails" },
  { act: "sleep", when: "Three quiet minutes" },
  { act: "wait", when: "Your turn" },
  { act: "pass", when: "Tests pass" },
  { act: "full", when: "Low on context" },
  { act: "fly", when: "Feeling brave" },
  { act: "slide", when: "In a hurry" },
  { act: "dance", when: "No reason" },
  { act: "walk", when: "Going for a stroll" },
  { act: "love", when: "You double-click it" },
  { act: "idle", when: "Watching you" },
]

const SECRETS: readonly Trick[] = [
  { act: "secret", when: "Only you see this" },
  { act: "snowman", when: "At Christmas" },
]

function Playground({ hasSecrets }: { hasSecrets: boolean }) {
  const tricks = hasSecrets ? [...TRICKS, ...SECRETS] : TRICKS
  const [settings, setSettings] = useSettings()
  const [current, setCurrent] = useState<Act>("idle")
  const [request, setRequest] = useState<{ id: number; act: Act }>()

  return (
    <main className="mx-auto grid w-full max-w-5xl flex-1 content-start gap-x-8 px-5 pb-8 md:grid-cols-2 md:content-center">
      <title>Playground · flight-deck</title>
      <h1 className="sr-only">Playground</h1>
      <div className="sticky top-0 z-10 self-end bg-background py-4 md:static md:py-0">
        <Preview settings={settings} request={request} onAct={setCurrent} />
      </div>
      <ul className="row-span-2 grid auto-rows-fr grid-cols-2 gap-px border bg-border sm:grid-cols-4">
        {tricks.map(({ act, when }) => (
          <li
            key={act}
            className={cn(
              "bg-background",
              // The last one takes what is left of its row.
              tricks.length % 2 === 1 && "last:col-span-2",
              tricks.length % 4 === 1 && "sm:last:col-span-4"
            )}
          >
            <Button
              variant={current === act ? "secondary" : "ghost"}
              aria-label={`Play ${act}`}
              className="h-full w-full flex-col items-stretch gap-1 p-3 text-left whitespace-normal"
              onClick={() =>
                setRequest((last) => ({ id: (last?.id ?? 0) + 1, act }))
              }
            >
              <Pet
                className="mx-auto max-w-32"
                name={settings.name}
                loop={act}
                isWorktree={settings.isWorktree}
              />
              <span className="mt-1">{act}</span>
              <span className="font-normal tracking-normal text-muted-foreground normal-case">
                {when}
              </span>
            </Button>
          </li>
        ))}
      </ul>
      <Controls
        settings={settings}
        onChange={setSettings}
        className="mt-8 self-start md:col-start-1"
      />
    </main>
  )
}

export { Playground }
