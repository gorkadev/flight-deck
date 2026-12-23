import { act, render, screen, within } from "@testing-library/react"
import userEvent from "@testing-library/user-event"
import { createAgent } from "@ui-sdk/react/agent"
import { MemoryRouter } from "react-router"
import { beforeEach, expect, test, vi } from "vitest"
import { ThemeProvider } from "@/components/theme-provider"
import { App } from "./App"
import readme from "../../README.md?raw"
import { MODS, promptFor } from "@/lib/install-prompt"
import { areSecretsVisible } from "@/lib/secrets"

const agent = createAgent()

beforeEach(() => {
  localStorage.clear()
  localStorage.setItem("flight-deck:secrets", "off")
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
  open("/playground")
  expect(screen.getByText(/main · original/)).toBeTruthy()

  screen.getByRole("switch", { name: "In a worktree" }).focus()
  await userEvent.keyboard(" ")

  expect(screen.getByText(/feat\/login · worktree/)).toBeTruthy()
})

test("the home page shows a branch and a worktree side by side", () => {
  open()
  const waypoint = within(
    screen.getByRole("region", { name: "Know where you are" })
  )
  expect(waypoint.getByText(/main · original/)).toBeTruthy()
  expect(waypoint.getByText(/feat\/login · worktree/)).toBeTruthy()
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
  ["on", 17],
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

test("copies a prompt that installs only the picked mods", async () => {
  const user = userEvent.setup()
  open()
  const copy = screen.getByRole("button", { name: "Copy install prompt" })

  await user.click(copy)
  const both = await navigator.clipboard.readText()
  expect(both).toContain("claude plugin marketplace add gorkadev/flight-deck")
  expect(both).toContain("claude plugin install crew@flight-deck")
  expect(both).toContain("claude plugin install waypoint@flight-deck")
  expect(screen.getByRole("button", { name: "Copied" })).toBeTruthy()

  await user.click(screen.getByRole("checkbox", { name: "crew" }))
  await user.click(screen.getByRole("button", { name: "Copy install prompt" }))
  const one = await navigator.clipboard.readText()
  expect(one).not.toContain("crew")
  expect(one).toContain("claude plugin install waypoint@flight-deck")
})

test("there is nothing to copy with no mod picked", async () => {
  open()
  for (const name of ["crew", "waypoint"]) {
    await userEvent.click(screen.getByRole("checkbox", { name }))
  }
  expect(
    screen
      .getByRole("button", { name: "Copy install prompt" })
      .matches(":disabled, [aria-disabled=true]")
  ).toBe(true)
})

test("shows the prompt when the clipboard is out of reach", async () => {
  const user = userEvent.setup()
  vi.spyOn(navigator.clipboard, "writeText").mockRejectedValueOnce(new Error())
  open()
  expect(screen.queryByText(/claude plugin install/)).toBeNull()

  await user.click(screen.getByRole("button", { name: "Copy install prompt" }))

  expect(await screen.findByText(/claude plugin install/)).toBeTruthy()
})

test("the readme has the same prompt", () => {
  expect(readme).toContain(promptFor(MODS))
})
