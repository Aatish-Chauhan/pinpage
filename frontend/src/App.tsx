import { Route, Routes } from 'react-router-dom'
import { TopBar } from './components/TopBar'
import { QuizOverlay } from './components/quiz/QuizOverlay'
import { BreakOverlay } from './components/timer/BreakOverlay'
import { useTimerTicker } from './hooks/useTimerTicker'
import { Progress } from './pages/Progress'
import { Workspace } from './pages/Workspace'

export function App() {
  useTimerTicker()

  return (
    <div className="flex h-screen flex-col">
      <TopBar />
      <main className="min-h-0 flex-1">
        <Routes>
          <Route path="/" element={<Workspace />} />
          <Route path="/progress" element={<Progress />} />
        </Routes>
      </main>
      <QuizOverlay />
      <BreakOverlay />
    </div>
  )
}
