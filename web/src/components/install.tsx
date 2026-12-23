import { useEffect, useState } from "react"
import {
  ArrowDown01Icon,
  Copy01Icon,
  Tick02Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Button } from "@/components/ui/button"
import { Checkbox } from "@/components/ui/checkbox"
import { CodeBlock, CodeBlockContent } from "@/components/ui/code-block"
import {
  Collapsible,
  CollapsibleContent,
  CollapsibleTrigger,
} from "@/components/ui/collapsible"
import { Field, FieldLabel } from "@/components/ui/field"

const MODS = ["wingman", "waypoint"] as const
type Mod = (typeof MODS)[number]

function promptFor(mods: readonly Mod[]) {
  return `Install ${mods.join(" and ")} for Claude Code, from the flight-deck marketplace (github.com/gorkadev/flight-deck). Run:

claude plugin marketplace add gorkadev/flight-deck
${mods.map((mod) => `claude plugin install ${mod}@flight-deck`).join("\n")}

When it is done, tell me to start a new session to see it, and that /plugin → Marketplaces → flight-deck → Enable auto-update keeps it up to date.`
}

/** One prompt to paste into Claude Code, which then does the installing. */
function Install() {
  const [picked, setPicked] = useState<readonly Mod[]>(MODS)
  const [isCopied, setIsCopied] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const prompt = promptFor(picked)

  useEffect(() => {
    if (!isCopied) return
    const timer = setTimeout(() => setIsCopied(false), 2000)
    return () => clearTimeout(timer)
  }, [isCopied])

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(prompt)
      setIsCopied(true)
    } catch {
      // No access to the clipboard: show it, to be copied by hand.
      setIsOpen(true)
    }
  }

  return (
    <Collapsible
      open={isOpen && picked.length > 0}
      onOpenChange={setIsOpen}
      className="flex flex-col gap-3"
    >
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <Button
          className="min-w-56"
          disabled={picked.length === 0}
          onClick={copy}
        >
          <HugeiconsIcon
            icon={isCopied ? Tick02Icon : Copy01Icon}
            data-icon="inline-start"
          />
          {isCopied ? "Copied" : "Copy install prompt"}
        </Button>
        <p className="text-sm text-muted-foreground">
          Paste it into Claude Code, and it installs:
        </p>
        {MODS.map((mod) => (
          <Field key={mod} orientation="horizontal" className="w-auto">
            <Checkbox
              id={`install-${mod}`}
              checked={picked.includes(mod)}
              onCheckedChange={(checked) => {
                setIsCopied(false)
                setPicked((last) =>
                  MODS.filter((known) =>
                    known === mod ? checked : last.includes(known)
                  )
                )
              }}
            />
            <FieldLabel htmlFor={`install-${mod}`}>{mod}</FieldLabel>
          </Field>
        ))}
        <CollapsibleTrigger
          disabled={picked.length === 0}
          render={<Button variant="ghost" size="xs" />}
        >
          What it copies
          <HugeiconsIcon icon={ArrowDown01Icon} data-icon="inline-end" />
        </CollapsibleTrigger>
        <span aria-live="polite" className="sr-only">
          {isCopied ? "Copied. Paste it into Claude Code." : ""}
        </span>
      </div>
      <CollapsibleContent>
        <CodeBlock size="sm">
          <CodeBlockContent wrap>{prompt}</CodeBlockContent>
        </CodeBlock>
      </CollapsibleContent>
    </Collapsible>
  )
}

export { Install }
