const PARAMETER = "secrets"
// The rest of gorkadev.com shares this storage.
const KEY = "flight-deck:secrets"

/**
 * Whether to show what is meant to be found by chance. On in development; elsewhere `?secrets=on` turns
 * it on for this browser, and `?secrets=off` turns it off anywhere. It hides, it does not protect.
 */
export function areSecretsVisible() {
  const url = new URL(window.location.href)
  const asked = url.searchParams.get(PARAMETER)
  if (asked === "on" || asked === "off") {
    localStorage.setItem(KEY, asked)
    // Gone from the address bar, so that a shared link does not give it away.
    url.searchParams.delete(PARAMETER)
    window.history.replaceState(window.history.state, "", url)
  }
  const chosen = localStorage.getItem(KEY)
  return chosen === null ? import.meta.env.DEV : chosen === "on"
}
