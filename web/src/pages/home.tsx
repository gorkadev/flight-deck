import { ArrowRight02Icon } from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link } from "react-router"
import { Install } from "@/components/install"
import { Controls, Preview, useSettings } from "@/components/preview"
import { Button } from "@/components/ui/button"

function Home() {
  const [settings, setSettings] = useSettings()

  return (
    <main className="mx-auto flex w-full max-w-5xl flex-1 flex-col justify-center gap-7 px-5 pt-4 pb-6">
      <title>flight-deck</title>
      <div className="flex flex-col gap-1.5">
        <h1 className="text-lg font-semibold">Mods for Claude Code</h1>
        <p className="text-sm text-muted-foreground">
          A pet that works when Claude works, and the branch you are on. Right
          above your prompt.
        </p>
      </div>
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        <Preview settings={settings} />
        <div className="flex flex-col gap-8">
          <Controls settings={settings} onChange={setSettings} />
          <Button render={<Link to="/playground" />}>
            See every trick
            <HugeiconsIcon icon={ArrowRight02Icon} data-icon="inline-end" />
          </Button>
        </div>
      </div>
      <Install />
    </main>
  )
}

export { Home }
