import { act, render, screen } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/react/agent"
import { MemoryRouter } from "react-router"
import { beforeEach, expect, test } from "vitest"
import { ThemeProvider } from "@/components/theme-provider"
import { App } from "./App"
import { areSecretsVisible } from "@/lib/secrets"

const agent = createAgent()

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem("secrets", "off")
})

function open(path = "/") {
  render(
    <ThemeProvider>
      <MemoryRouter initialEntries={[path]}>
        <App />
      </MemoryRouter>
    </ThemeProvider>
  )
}

test.each(["/", "/playground"])("every control on %s has a name", (path) => {
  open(path)

  const entries = agent
    .snapshot()
    .filter(
      ({ offPage, component }) =>
        !offPage && component !== "more" && component !== "closed"
    )
  for (const { component, ref, label } of entries) {
    expect(label, `${component} ${ref} has no name`).toBeTruthy()
  }
  const labels = entries.map(({ label }) => label)
  for (const label of ["Claude is working", "In a worktree", "Freeze"]) {
    expect(labels).toContain(label)
  }
  expect(screen.getAllByRole("slider", { name: "Speed" })).not.toHaveLength(0)
})

test("the worktree switch turns the preview into a worktree", async () => {
  open()
  expect(screen.getByText(/main · original/)).toBeTruthy()

  screen.getByRole("switch", { name: "In a worktree" }).focus()
  await userEvent.keyboard(" ")

  expect(screen.getByText(/feat\/login · worktree/)).toBeTruthy()
})

test("two switches flipped at once both stay on", () => {
  open()
  const working = screen.getByRole("switch", { name: "Claude is working" })
  const worktree = screen.getByRole("switch", { name: "In a worktree" })

  act(() => {
    working.click()
    worktree.click()
  })

  expect(working.getAttribute("aria-checked")).toBe("true")
  expect(worktree.getAttribute("aria-checked")).toBe("true")
})

test("the pet can be changed, and one is always picked", async () => {
  open()
  const slash = screen.getByRole("button", { name: "slash" })
  expect(slash.getAttribute("aria-pressed")).toBe("false")

  await userEvent.click(slash)
  expect(slash.getAttribute("aria-pressed")).toBe("true")
  await userEvent.click(slash)
  expect(slash.getAttribute("aria-pressed")).toBe("true")
})

test.each([
  ["on", 16],
  ["off", 15],
])("?secrets=%s is remembered and leaves the address", (choice, tiles) => {
  window.history.replaceState(null, "", `/?secrets=${choice}`)
  expect(areSecretsVisible()).toBe(choice === "on")
  expect(window.location.search).toBe("")
  expect(areSecretsVisible()).toBe(choice === "on")

  open("/playground")
  expect(screen.getAllByRole("button", { name: /^Play / })).toHaveLength(tiles)
})

test("the tricks are one link away from the home page", async () => {
  open()
  await userEvent.click(screen.getByRole("link", { name: "See every trick" }))

  expect(screen.getAllByRole("button", { name: /^Play / })).toHaveLength(15)
})

test("copies the commands of the tab that is open", async () => {
  const user = userEvent.setup()
  open()

  await user.click(screen.getByRole("tab", { name: "Shell" }))
  await user.click(screen.getByRole("button", { name: "Copy" }))

  expect(await navigator.clipboard.readText()).toMatch(/^claude plugin/)
})
