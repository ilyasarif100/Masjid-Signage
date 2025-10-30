import { BrowserRouter as Router, Routes, Route } from 'react-router-dom'
import Display from './pages/Display'
import AdminConfig from './pages/AdminConfig'

function AppRoutes() {
  return (
    <Routes>
      <Route path="/admin" element={<AdminConfig />} />
      <Route path="/display" element={<Display />} />
      <Route path="/" element={<Display />} />
    </Routes>
  )
}

function App() {
  return (
    <Router>
      <AppRoutes />
    </Router>
  )
}

export default App
