import { useState } from 'react'
import { BrowserRouter, Routes, Route, Link } from 'react-router'
import Page1 from './Page1.tsx'
function App() {
  const [count, setCount] = useState(0)

  return (
    <>
        <BrowserRouter>
            <Routes>
                <Route path="/" element={<Page1 />} />
            </Routes>
        </BrowserRouter>
    </>
  )
}

export default App