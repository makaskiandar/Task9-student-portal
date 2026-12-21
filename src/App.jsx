import { Routes, Route, Navigate } from 'react-router-dom'
import Home from './pages/Home/Home'
import Exam from './pages/Exam/Exam'
import Result from './pages/Result/Result'
import SignInModal from './components/SignInModal'

export default function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/exam/:examId" element={<Exam />} />
        <Route path="/result/:resultId" element={<Result />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <SignInModal />
    </>
  )
}