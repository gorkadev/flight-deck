import { useState } from "react"
import { Navigate, Route, Routes } from "react-router"
import { SiteHeader } from "@/components/site-header"
import { Home } from "@/pages/home"
import { areSecretsVisible } from "@/lib/secrets"
import { Playground } from "@/pages/playground"

export function App() {
  const [hasSecrets] = useState(areSecretsVisible)

  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <Routes>
        <Route index element={<Home />} />
        <Route
          path="playground"
          element={<Playground hasSecrets={hasSecrets} />}
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
