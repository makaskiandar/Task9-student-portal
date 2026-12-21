import { useCallback, useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { Query } from 'appwrite'
import { ShieldCheck, LogIn } from 'lucide-react'
import Navbar from '../../components/Navbar'
import ExamCard from './ExamCard'
import { databases } from '../../lib/appwrite'
import { DB_ID, EXAMS_COL, RESULTS_COL } from '../../lib/config'
import { useAuth } from '../../context/AuthContext'

export default function Home() {
  const { user, loading: authLoading, setAuthOpen } = useAuth()
  const navigate = useNavigate()
  const [exams, setExams] = useState([])
  const [loading, setLoading] = useState(true)
  const [attempts, setAttempts] = useState({}) // examId -> result row

  const fetchExams = useCallback(async () => {
    setLoading(true)
    try {
      const res = await databases.listDocuments(DB_ID, EXAMS_COL, [
        Query.equal('isActive', true),
        Query.orderDesc('$createdAt'),
      ])
      setExams(res.documents)
    } catch (err) {
      console.error(err)
    } finally {
      setLoading(false)
    }
  }, [])

  const fetchAttempts = useCallback(async () => {
    if (!user) return setAttempts({})
    try {
      const res = await databases.listDocuments(DB_ID, RESULTS_COL, [
        Query.equal('studentId', user.$id),
        Query.limit(100),
      ])
      setAttempts(Object.fromEntries(res.documents.map((r) => [r.examId, r])))
    } catch (e) {
      console.error(e)
    }
  }, [user])

  useEffect(() => { fetchExams() }, [fetchExams])
  useEffect(() => { fetchAttempts() }, [fetchAttempts])

  const handleStart = (exam) => {
    if (!user) return setAuthOpen(true)
    if (attempts[exam.$id]) return navigate(`/result/${attempts[exam.$id].$id}`)
    navigate(`/exam/${exam.$id}`)
  }

  return (
    <div className="min-h-screen bg-gradient-to-b from-blue-50 to-indigo-50/40">
      <Navbar onRefresh={() => { fetchExams(); fetchAttempts() }} />

      <main className="mx-auto max-w-6xl px-4 py-8">
        {/* Hero */}
        <section className="rounded-3xl bg-gradient-to-br from-indigo-950 via-indigo-800 to-indigo-600 p-8 text-white md:p-12">
          <span className="inline-flex items-center gap-2 rounded-full bg-white/10 px-3 py-1 text-xs font-bold text-amber-300">
            <ShieldCheck size={14} /> Secure Fullscreen Examination Mode
          </span>
          <h2 className="mt-5 text-4xl font-extrabold md:text-5xl">MAHI Exam Center</h2>
          <p className="mt-3 max-w-xl text-sm text-indigo-100">
            Sign in with your account and profile photo, choose your teacher's active MCQ
            exam, and get instant auto-graded results upon completion.
          </p>
          {!authLoading && !user && (
            <button
              onClick={() => setAuthOpen(true)}
              className="mt-6 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2.5 text-sm font-bold text-slate-900 hover:bg-amber-300"
            >
              <LogIn size={16} /> Student Sign In / Profile
            </button>
          )}
        </section>

        {/* Exams */}
        <div className="mt-10 flex items-end justify-between">
          <div>
            <h2 className="text-2xl font-extrabold text-slate-900">Available Exams</h2>
            <p className="text-sm text-slate-500">
              Select an exam uploaded by your teacher to enter secure fullscreen mode.
            </p>
          </div>
          <span className="rounded-full bg-white px-4 py-1.5 text-xs font-bold text-blue-700 shadow-sm">
            {exams.length} Active Exam{exams.length !== 1 && 's'}
          </span>
        </div>

        <div className="mt-6 flex flex-wrap gap-6">
          {loading ? (
            <p className="text-sm text-slate-400">Loading exams…</p>
          ) : exams.length === 0 ? (
            <p className="text-sm text-slate-400">No active exams right now.</p>
          ) : (
            exams.map((e) => (
              <ExamCard
                key={e.$id}
                exam={e}
                result={attempts[e.$id]}
                onStart={handleStart}
                onViewResult={(r) => navigate(`/result/${r.$id}`)}
              />
            ))
          )}
        </div>
      </main>
    </div>
  )
}