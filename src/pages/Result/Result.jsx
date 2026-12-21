import { useEffect, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import confetti from 'canvas-confetti'
import { Loader2, PartyPopper } from 'lucide-react'
import { databases } from '../../lib/appwrite'
import { DB_ID, RESULTS_COL } from '../../lib/config'
import { useAuth } from '../../context/AuthContext'

const fireConfetti = () => {
  const end = Date.now() + 1800
  ;(function frame() {
    confetti({ particleCount: 4, angle: 60, spread: 70, origin: { x: 0 } })
    confetti({ particleCount: 4, angle: 120, spread: 70, origin: { x: 1 } })
    if (Date.now() < end) requestAnimationFrame(frame)
  })()
}

export default function Result() {
  const { resultId } = useParams()
  const navigate = useNavigate()
  const { user, loading: authLoading } = useAuth()
  const [result, setResult] = useState(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    if (authLoading) return
    if (!user) return navigate('/', { replace: true })

    databases
      .getDocument(DB_ID, RESULTS_COL, resultId)
      .then((doc) => {
        setResult(doc)
        if (doc.score > 0) fireConfetti()
      })
      .catch(() => setFailed(true))
  }, [authLoading, user, resultId, navigate])

  if (failed)
    return (
      <div className="grid min-h-screen place-items-center">
        <div className="text-center">
          <p className="font-bold text-red-600">Result not found.</p>
          <button onClick={() => navigate('/')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">
            Back to MAHI Exam Center
          </button>
        </div>
      </div>
    )

  if (!result)
    return (
      <div className="grid min-h-screen place-items-center">
        <Loader2 className="animate-spin text-blue-600" size={32} />
      </div>
    )

  const { score, total, examTitle, violations } = result
  const pct = Math.round((score / total) * 100)
  const title = pct >= 80 ? 'Congratulations!' : pct >= 50 ? 'Nice work!' : 'Keep pushing!'

  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-blue-50 to-indigo-50/40 p-4">
      <div className="w-full max-w-sm rounded-3xl bg-white p-7 text-center shadow-xl">
        <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-amber-100 text-amber-500">
          <PartyPopper size={32} />
        </div>
        <p className="mt-4 text-[11px] font-extrabold uppercase tracking-widest text-emerald-600">
          Exam submitted & graded!
        </p>
        <h1 className="mt-1 text-3xl font-extrabold text-slate-900">{title}</h1>
        <p className="mt-1 text-xs text-slate-400">{examTitle}</p>

        <div className="mt-6 rounded-2xl bg-gradient-to-br from-indigo-50 to-emerald-50 p-6">
          <p className="text-[11px] font-bold uppercase tracking-widest text-slate-400">Your Score</p>
          <p className="mt-1 text-5xl font-extrabold text-blue-600">
            {score} / {total}
          </p>
          <span className="mt-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-bold text-slate-700">
            {pct}% Score
          </span>
        </div>

        <div className="mt-4 grid grid-cols-2 gap-3">
          <div className="rounded-2xl border border-emerald-100 bg-emerald-50 p-4">
            <p className="text-[11px] font-bold text-emerald-700">Correct MCQs</p>
            <p className="text-2xl font-extrabold text-emerald-700">{score}</p>
          </div>
          <div className="rounded-2xl border border-red-100 bg-red-50 p-4">
            <p className="text-[11px] font-bold text-red-700">Incorrect / Skipped</p>
            <p className="text-2xl font-extrabold text-red-700">{total - score}</p>
          </div>
        </div>

        {violations > 0 && (
          <p className="mt-3 text-xs font-semibold text-amber-600">
            {violations} violation{violations > 1 && 's'} recorded during this exam.
          </p>
        )}

        <button
          onClick={() => navigate('/', { replace: true })}
          className="mt-6 w-full rounded-2xl bg-blue-600 py-3 text-sm font-bold text-white shadow-lg shadow-blue-600/25"
        >
          Back to MAHI Exam Center
        </button>
      </div>
    </div>
  )
}