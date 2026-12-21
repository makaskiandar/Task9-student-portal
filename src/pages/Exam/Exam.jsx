import { useEffect, useRef, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
import { ID, Permission, Query, Role } from 'appwrite'
import {
  AlertTriangle, ChevronLeft, ChevronRight, Clock, Loader2,
  Maximize, Send, ShieldCheck,
} from 'lucide-react'
import { databases } from '../../lib/appwrite'
import { DB_ID, EXAMS_COL, RESULTS_COL } from '../../lib/config'
import { useAuth } from '../../context/AuthContext'

const MAX_VIOLATIONS = 3
const LABELS = ['A', 'B', 'C', 'D', 'E', 'F']
const fmt = (s) =>
  `${String(Math.floor(s / 60)).padStart(2, '0')}:${String(s % 60).padStart(2, '0')}`

export default function Exam() {
  const { examId } = useParams()
  const navigate = useNavigate()
  const { user, profile, loading: authLoading } = useAuth()

  const [exam, setExam] = useState(null)
  const [questions, setQuestions] = useState([])
  const [duration, setDuration] = useState(10) // minutes
  const [status, setStatus] = useState('loading') // loading | intro | running | submitting | failed | error
  const [error, setError] = useState('')

  const [answers, setAnswers] = useState({})
  const [current, setCurrent] = useState(0)
  const [timeLeft, setTimeLeft] = useState(0)
  const [violations, setViolations] = useState(0)
  const [warn, setWarn] = useState(false)
  const [confirmOpen, setConfirmOpen] = useState(false)

  const endAtRef = useRef(0)
  const submittedRef = useRef(false)
  const violationsRef = useRef(0)
  const lastFlagRef = useRef(0)
  const submitRef = useRef(() => {})

  /* ---------- load exam (and bounce if already attempted) ---------- */
  useEffect(() => {
    if (authLoading) return
    if (!user) return navigate('/', { replace: true })

    ;(async () => {
      try {
        const done = await databases.listDocuments(DB_ID, RESULTS_COL, [
          Query.equal('studentId', user.$id),
          Query.equal('examId', examId),
          Query.limit(1),
        ])
        if (done.total > 0) return navigate(`/result/${done.documents[0].$id}`, { replace: true })

        const doc = await databases.getDocument(DB_ID, EXAMS_COL, examId)
        const qs = typeof doc.questions === 'string' ? JSON.parse(doc.questions) : doc.questions
        if (!doc.isActive || !qs?.length) throw new Error('This exam is not available.')

        setExam(doc)
        setQuestions(qs)
        setDuration(doc.duration || Math.max(qs.length, 5))
        setStatus('intro')
      } catch (e) {
        setError(e.message || 'Could not load exam.')
        setStatus('error')
      }
    })()
  }, [authLoading, user, examId, navigate])

  /* ---------- start ---------- */
  const begin = async () => {
    try {
      await document.documentElement.requestFullscreen()
    } catch {
      /* some browsers (iOS) can't, we still let them in */
    }
    endAtRef.current = Date.now() + duration * 60 * 1000
    setTimeLeft(duration * 60)
    setStatus('running')
  }

  /* ---------- submit ---------- */
  const submit = async () => {
    if (submittedRef.current) return
    submittedRef.current = true
    setConfirmOpen(false)
    setWarn(false)
    setStatus('submitting')

    const score = questions.reduce((s, q, i) => s + (answers[i] === q.correct ? 1 : 0), 0)

    try {
           const res = await databases.createDocument(
        DB_ID,
        RESULTS_COL,
        ID.unique(),
        {
          studentId: user.$id,
          studentName: profile?.fullName ?? user.name,
          studentEmail: profile?.email ?? user.email,
          studentPhotoId: profile?.photoId ?? '',
          rollNo: profile?.rollNo ?? '',
          department: profile?.department ?? '',
          section: profile?.section ?? '',
          examId: exam.$id,
          examTitle: exam.title,
          teacherId: exam.teacherId,
          score,
          total: questions.length,
          violations: violationsRef.current,
        },
        [Permission.read(Role.user(user.$id))]      )
      if (document.fullscreenElement) await document.exitFullscreen().catch(() => {})
      navigate(`/result/${res.$id}`, { replace: true })
        } catch (e) {
      console.error(e)
      setError(e.message || 'Could not submit.')
      submittedRef.current = false
      setStatus('failed')
    }
  }
  submitRef.current = submit // always points at the latest answers

  /* ---------- timer ---------- */
  useEffect(() => {
    if (status !== 'running') return
    const id = setInterval(() => {
      const left = Math.max(0, Math.ceil((endAtRef.current - Date.now()) / 1000))
      setTimeLeft(left)
      if (left === 0) submitRef.current()
    }, 500)
    return () => clearInterval(id)
  }, [status])

  /* ---------- anti-cheat ---------- */
  useEffect(() => {
    if (status !== 'running') return

    const flag = () => {
      if (submittedRef.current) return
      const now = Date.now()
      if (now - lastFlagRef.current < 1500) return // one action = one strike
      lastFlagRef.current = now
      violationsRef.current += 1
      setViolations(violationsRef.current)
      if (violationsRef.current >= MAX_VIOLATIONS) submitRef.current()
      else setWarn(true)
    }

    const onFs = () => !document.fullscreenElement && document.documentElement.requestFullscreen && flag()
    const onVis = () => document.hidden && flag()
    const block = (e) => e.preventDefault()
    const onUnload = (e) => { e.preventDefault(); e.returnValue = '' }

    document.addEventListener('fullscreenchange', onFs)
    document.addEventListener('visibilitychange', onVis)
    document.addEventListener('contextmenu', block)
    document.addEventListener('copy', block)
    document.addEventListener('paste', block)
    window.addEventListener('beforeunload', onUnload)
    return () => {
      document.removeEventListener('fullscreenchange', onFs)
      document.removeEventListener('visibilitychange', onVis)
      document.removeEventListener('contextmenu', block)
      document.removeEventListener('copy', block)
      document.removeEventListener('paste', block)
      window.removeEventListener('beforeunload', onUnload)
    }
  }, [status])

  const backToFullscreen = async () => {
    try { await document.documentElement.requestFullscreen() } catch {}
    setWarn(false)
  }

  /* ---------- screens ---------- */
  if (status === 'loading' || status === 'submitting')
    return (
      <Center>
        <Loader2 className="animate-spin text-blue-600" size={32} />
        <p className="mt-3 text-sm font-semibold text-slate-500">
          {status === 'loading' ? 'Loading exam…' : 'Submitting your answers…'}
        </p>
      </Center>
    )

  if (status === 'error')
    return (
      <Center>
        <p className="font-bold text-red-600">{error}</p>
        <button onClick={() => navigate('/')} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">
          Back to Exam Center
        </button>
      </Center>
    )

  if (status === 'failed')
    return (
      <Center>
                <p className="font-bold text-red-600">Couldn't submit.</p>
        <p className="mt-1 max-w-sm text-center text-xs text-slate-500">{error}</p>
        <button onClick={() => submitRef.current()} className="mt-4 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white">
          Retry Submit
        </button>
      </Center>
    )

  if (status === 'intro')
    return (
      <Center>
        <div className="w-full max-w-md rounded-3xl bg-white p-7 shadow-xl">
          <span className="inline-flex items-center gap-2 rounded-full bg-blue-50 px-3 py-1 text-xs font-bold text-blue-700">
            <ShieldCheck size={14} /> Secure Exam Mode
          </span>
          <h1 className="mt-4 text-2xl font-extrabold text-slate-900">{exam.title}</h1>
          <p className="text-sm text-slate-500">
            {exam.subject} • {questions.length} MCQs • {duration} min
          </p>

          <ul className="mt-5 space-y-2 text-sm text-slate-600">
            <li>• The exam runs in <b>fullscreen</b>. Leaving it counts as a violation.</li>
            <li>• Switching tabs or windows also counts as a violation.</li>
            <li>• <b>{MAX_VIOLATIONS} violations</b> = auto-submit.</li>
            <li>• Timer runs out = auto-submit.</li>
            <li>• You can only attempt this exam <b>once</b>.</li>
          </ul>

          <button
            onClick={begin}
            className="mt-6 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white"
          >
            <Maximize size={16} /> Enter Fullscreen & Begin
          </button>
          <button onClick={() => navigate('/')} className="mt-2 w-full py-2 text-xs font-bold text-slate-400 hover:text-slate-600">
            Cancel
          </button>
        </div>
      </Center>
    )

  /* ---------- running ---------- */
  const q = questions[current]
  const answered = Object.keys(answers).length
  const low = timeLeft <= 60

  return (
    <div className="flex min-h-screen select-none flex-col bg-gradient-to-b from-blue-50 to-indigo-50/40">
      {/* top bar */}
      <header className="border-b border-slate-100 bg-white px-4 py-3">
        <div className="mx-auto flex max-w-5xl items-center justify-between gap-3">
          <div className="min-w-0">
            <h1 className="truncate text-sm font-extrabold text-slate-900">{exam.title}</h1>
            <p className="text-xs text-slate-500">
              {answered}/{questions.length} answered • Violations {violations}/{MAX_VIOLATIONS}
            </p>
          </div>
          <div
            className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-extrabold tabular-nums ${
              low ? 'animate-pulse bg-red-50 text-red-600' : 'bg-blue-50 text-blue-700'
            }`}
          >
            <Clock size={16} /> {fmt(timeLeft)}
          </div>
        </div>
        <div className="mx-auto mt-3 h-1.5 max-w-5xl overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full bg-blue-600 transition-all"
            style={{ width: `${((current + 1) / questions.length) * 100}%` }}
          />
        </div>
      </header>

      <main className="mx-auto grid w-full max-w-5xl flex-1 gap-6 p-4 md:grid-cols-[1fr_220px]">
        {/* question */}
        <section className="rounded-3xl bg-white p-6 shadow-sm">
          <p className="text-xs font-bold uppercase tracking-widest text-blue-600">
            Question {current + 1} of {questions.length}
          </p>
          <h2 className="mt-2 text-xl font-bold leading-snug text-slate-900">{q.question}</h2>

          <div className="mt-6 space-y-3">
            {q.options.map((opt, i) => {
              const picked = answers[current] === i
              return (
                <button
                  key={i}
                  onClick={() => setAnswers((a) => ({ ...a, [current]: i }))}
                  className={`flex w-full items-center gap-3 rounded-2xl border-2 px-4 py-3 text-left text-sm font-semibold transition ${
                    picked
                      ? 'border-blue-600 bg-blue-50 text-blue-900'
                      : 'border-slate-100 bg-slate-50 text-slate-700 hover:border-blue-200'
                  }`}
                >
                  <span
                    className={`grid h-7 w-7 shrink-0 place-items-center rounded-lg text-xs font-extrabold ${
                      picked ? 'bg-blue-600 text-white' : 'bg-white text-slate-500'
                    }`}
                  >
                    {LABELS[i]}
                  </span>
                  {opt}
                </button>
              )
            })}
          </div>

          <div className="mt-8 flex items-center justify-between">
            <button
              disabled={current === 0}
              onClick={() => setCurrent((c) => c - 1)}
              className="flex items-center gap-1 rounded-xl bg-slate-100 px-4 py-2.5 text-sm font-bold text-slate-600 disabled:opacity-40"
            >
              <ChevronLeft size={16} /> Prev
            </button>

            {current === questions.length - 1 ? (
              <button
                onClick={() => setConfirmOpen(true)}
                className="flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-2.5 text-sm font-bold text-white"
              >
                <Send size={14} /> Submit Exam
              </button>
            ) : (
              <button
                onClick={() => setCurrent((c) => c + 1)}
                className="flex items-center gap-1 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-bold text-white"
              >
                Next <ChevronRight size={16} />
              </button>
            )}
          </div>
        </section>

        {/* navigator */}
        <aside className="h-fit rounded-3xl bg-white p-5 shadow-sm">
          <p className="mb-3 text-xs font-bold uppercase tracking-widest text-slate-400">Questions</p>
          <div className="grid grid-cols-5 gap-2">
            {questions.map((_, i) => (
              <button
                key={i}
                onClick={() => setCurrent(i)}
                className={`aspect-square rounded-lg text-xs font-bold ${
                  i === current
                    ? 'bg-blue-600 text-white'
                    : answers[i] !== undefined
                    ? 'bg-emerald-100 text-emerald-700'
                    : 'bg-slate-100 text-slate-500'
                }`}
              >
                {i + 1}
              </button>
            ))}
          </div>
          <button
            onClick={() => setConfirmOpen(true)}
            className="mt-5 w-full rounded-xl border border-slate-200 py-2.5 text-xs font-bold text-slate-700 hover:bg-slate-50"
          >
            Finish & Submit
          </button>
        </aside>
      </main>

      {/* confirm submit */}
      {confirmOpen && (
        <Overlay>
          <h3 className="text-lg font-extrabold text-slate-900">Submit exam?</h3>
          <p className="mt-2 text-sm text-slate-500">
            You answered <b>{answered}</b> of <b>{questions.length}</b>
            {answered < questions.length && ` (${questions.length - answered} unanswered)`}. You can't change
            answers after submitting.
          </p>
          <div className="mt-6 flex gap-3">
            <button onClick={() => setConfirmOpen(false)} className="flex-1 rounded-xl bg-slate-100 py-2.5 text-sm font-bold text-slate-600">
              Keep going
            </button>
            <button onClick={() => submitRef.current()} className="flex-1 rounded-xl bg-emerald-600 py-2.5 text-sm font-bold text-white">
              Submit
            </button>
          </div>
        </Overlay>
      )}

      {/* violation warning */}
      {warn && (
        <Overlay>
          <div className="grid h-12 w-12 place-items-center rounded-full bg-amber-100 text-amber-600">
            <AlertTriangle size={24} />
          </div>
          <h3 className="mt-4 text-lg font-extrabold text-slate-900">
            Warning {violations}/{MAX_VIOLATIONS}
          </h3>
          <p className="mt-2 text-sm text-slate-500">
            You left the exam screen. {MAX_VIOLATIONS - violations} more and your exam is
            auto-submitted. Timer is still running.
          </p>
          <button onClick={backToFullscreen} className="mt-6 w-full rounded-xl bg-blue-600 py-2.5 text-sm font-bold text-white">
            Return to Fullscreen
          </button>
        </Overlay>
      )}
    </div>
  )
}

function Center({ children }) {
  return (
    <div className="grid min-h-screen place-items-center bg-gradient-to-b from-blue-50 to-indigo-50/40 p-4">
      <div className="flex flex-col items-center">{children}</div>
    </div>
  )
}

function Overlay({ children }) {
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/60 p-4 backdrop-blur-sm">
      <div className="w-full max-w-sm rounded-3xl bg-white p-6 shadow-2xl">{children}</div>
    </div>
  )
}