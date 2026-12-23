import type { ReactNode } from "react"
import { cn } from "@/lib/utils"

type TerminalProps = {
  /** What is above the prompt, at the right: the pet. */
  pet?: ReactNode
  branch: string
  isWorktree?: boolean
  context?: string
  prompt?: string
  className?: string
}

/** A Claude Code session, dark whatever the page's theme is, as terminals are. */
function Terminal({
  pet,
  branch,
  isWorktree = false,
  context,
  prompt = "",
  className,
}: TerminalProps) {
  return (
    <div
      className={cn(
        "dark flex flex-col border bg-background p-4 font-mono text-xs text-foreground",
        className
      )}
    >
      {pet}
      <div className="flex justify-between gap-4 text-muted-foreground">
        <span className={cn("truncate", isWorktree && "text-success")}>
          ⎇ {branch} · {isWorktree ? "worktree" : "original"}
        </span>
        {context && <span className="shrink-0">context {context}</span>}
      </div>
      <div className="mt-2 flex border-y py-2">
        <span className="mr-2" aria-hidden="true">
          ❯
        </span>
        <span className="truncate">{prompt}</span>
        <span
          className="ml-px inline-block w-[1ch] bg-foreground/80"
          aria-hidden="true"
        />
      </div>
    </div>
  )
}

export { Terminal }
