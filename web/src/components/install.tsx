import { useState } from "react"
import {
  CommandLineIcon,
  ComputerTerminal01Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import {
  CodeBlock,
  CodeBlockActions,
  CodeBlockContent,
  CodeBlockCopyButton,
  CodeBlockHeader,
} from "@/components/ui/code-block"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"

const WAYS = [
  {
    id: "session",
    title: "Claude Code",
    icon: ComputerTerminal01Icon,
    commands:
      "/plugin marketplace add gorkadev/flight-deck\n/plugin install wingman@flight-deck\n/plugin install waypoint@flight-deck",
  },
  {
    id: "shell",
    title: "Shell",
    icon: CommandLineIcon,
    commands:
      "claude plugin marketplace add gorkadev/flight-deck\nclaude plugin install wingman@flight-deck\nclaude plugin install waypoint@flight-deck",
  },
]

function Install() {
  const [way, setWay] = useState<string | null>("session")
  const commands = WAYS.find(({ id }) => id === way)?.commands ?? ""

  return (
    <Tabs value={way} onValueChange={setWay}>
      <CodeBlock size="sm">
        <CodeBlockHeader>
          <TabsList variant="line" aria-label="Where to install from">
            {WAYS.map(({ id, title, icon }) => (
              <TabsTrigger key={id} value={id}>
                <HugeiconsIcon icon={icon} data-icon="inline-start" />
                {title}
              </TabsTrigger>
            ))}
          </TabsList>
          <CodeBlockActions>
            <CodeBlockCopyButton value={commands} />
          </CodeBlockActions>
        </CodeBlockHeader>
        {WAYS.map(({ id, commands: lines }) => (
          <TabsContent key={id} value={id}>
            <CodeBlockContent>{lines}</CodeBlockContent>
          </TabsContent>
        ))}
      </CodeBlock>
    </Tabs>
  )
}

export { Install }
