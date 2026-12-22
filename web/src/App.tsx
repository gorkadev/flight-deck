import { Navigate, Route, Routes } from "react-router"
import { SiteHeader } from "@/components/site-header"
import { Home } from "@/pages/home"

export function App() {
  return (
    <div className="flex min-h-svh flex-col">
      <SiteHeader />
      <Routes>
        <Route index element={<Home />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
