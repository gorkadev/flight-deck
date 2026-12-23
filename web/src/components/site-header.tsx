import {
  GameController03Icon,
  Moon02Icon,
  Sun03Icon,
} from "@hugeicons/core-free-icons"
import { HugeiconsIcon } from "@hugeicons/react"
import { Link } from "react-router"
import { GithubMark } from "@/components/github-mark"
import { useTheme } from "@/components/theme-provider"
import { Button } from "@/components/ui/button"

const REPOSITORY = "https://github.com/gorkadev/flight-deck"

function SiteHeader() {
  const { setTheme } = useTheme()

  const toggleTheme = () => {
    const isDark = document.documentElement.classList.contains("dark")
    setTheme(isDark ? "light" : "dark")
  }

  return (
    <header className="mx-auto flex h-14 w-full max-w-5xl items-center gap-1 px-5">
      <Link
        to="/"
        className="mr-auto flex items-center gap-2 text-sm font-semibold"
      >
        <img
          src={`${import.meta.env.BASE_URL}favicon.svg`}
          alt=""
          className="size-5"
        />
        flight-deck
      </Link>
      <Button variant="ghost" size="sm" render={<Link to="/playground" />}>
        <HugeiconsIcon icon={GameController03Icon} data-icon="inline-start" />
        Playground
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="Switch theme"
        onClick={toggleTheme}
      >
        <HugeiconsIcon icon={Sun03Icon} className="hidden dark:block" />
        <HugeiconsIcon icon={Moon02Icon} className="dark:hidden" />
      </Button>
      <Button
        variant="ghost"
        size="icon-sm"
        aria-label="flight-deck on GitHub"
        render={<a href={REPOSITORY} />}
      >
        <GithubMark />
      </Button>
    </header>
  )
}

export { SiteHeader }
