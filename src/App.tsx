import { BrowserRouter, Routes, Route } from 'react-router'
import QuizPage from './features/quiz/QuizPage'
function App() {
  return (
    <>
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<QuizPage />} />
            </Routes>
        </BrowserRouter>
    </>
  )
}

export default App