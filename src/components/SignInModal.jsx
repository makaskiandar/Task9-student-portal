import { useEffect, useRef, useState } from 'react'
import {
  X, ArrowRight, ArrowLeft, Camera, Image as ImageIcon,
  Loader2, RotateCcw, Check,
} from 'lucide-react'
import { useAuth } from '../context/AuthContext'

const SEMESTERS = ['1st', '2nd', '3rd', '4th', '5th', '6th', '7th', '8th']
const EMPTY = {
  fullName: '', rollNo: '', email: '', password: '',
  department: '', section: '', semester: '1st',
}

const inputCls =
  'w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none focus:border-blue-500 focus:bg-white'

function Field({ label, children, className = '' }) {
  return (
    <label className={`block ${className}`}>
      <span className="mb-1.5 block text-xs font-bold text-slate-700">{label} *</span>
      {children}
    </label>
  )
}

export default function SignInModal() {
  const { user, profile, authOpen, setAuthOpen, login, register, updateProfile } = useAuth()
  const editing = !!user

  const [mode, setMode] = useState('login') // 'login' | 'register'
  const [step, setStep] = useState(1)
  const [form, setForm] = useState(EMPTY)
  const [photo, setPhoto] = useState(null)
  const [preview, setPreview] = useState(null)
  const [cameraOn, setCameraOn] = useState(false)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const videoRef = useRef(null)
  const streamRef = useRef(null)
  const fileRef = useRef(null)

  const set = (k) => (e) => setForm((f) => ({ ...f, [k]: e.target.value }))

  const stopCamera = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop())
    streamRef.current = null
    setCameraOn(false)
  }

  const close = () => {
    stopCamera()
    setAuthOpen(false)
  }

  // reset every time the modal opens
  useEffect(() => {
    if (!authOpen) return
    setStep(1)
    setError('')
    setPhoto(null)
    setPreview(null)
       if (editing) {
      const { fullName = '', rollNo = '', department = '', section = '', semester = '1st' } = profile || {}
      setForm({ ...EMPTY, fullName, rollNo, department, section, semester })
    } else {
      setForm(EMPTY)
      setMode('login')
    }
    return stopCamera
    // eslint-disable-next-line
  }, [authOpen])

  // attach the stream once the <video> exists
  useEffect(() => {
    if (cameraOn && videoRef.current) videoRef.current.srcObject = streamRef.current
  }, [cameraOn])

  const startCamera = async () => {
    setError('')
    try {
      streamRef.current = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: 'user' },
      })
      setCameraOn(true)
    } catch {
      setError('Camera blocked or unavailable. Allow camera access or pick from gallery.')
    }
  }

  const usePhoto = (file) => {
    setPhoto(file)
    setPreview(URL.createObjectURL(file))
  }

  const snap = () => {
    const v = videoRef.current
    const c = document.createElement('canvas')
    c.width = v.videoWidth
    c.height = v.videoHeight
    c.getContext('2d').drawImage(v, 0, 0)
    c.toBlob(
      (blob) => {
        usePhoto(new File([blob], 'live-photo.jpg', { type: 'image/jpeg' }))
        stopCamera()
      },
      'image/jpeg',
      0.9
    )
  }

  const onGallery = (e) => {
    const f = e.target.files?.[0]
    if (f) usePhoto(f)
  }

  const retake = () => {
    setPhoto(null)
    setPreview(null)
  }

  const goNext = () => {
    const needed = ['fullName', 'rollNo', 'department', 'section']
    if (!editing) needed.push('email', 'password')
    if (needed.some((k) => !form[k].trim())) return setError('Fill in all the fields first.')
    if (!editing && form.password.length < 8)
      return setError('Password needs at least 8 characters.')
    setError('')
    setStep(2)
  }

  const submit = async () => {
    setError('')
    setBusy(true)
    try {
      if (editing) {
        const { email, password, ...details } = form
        await updateProfile(details, photo)
      } else if (mode === 'login') {
        await login(form.email, form.password)
      } else {
        if (!photo) throw new Error('Add a live photo to continue.')
        await register(form, photo)
      }
      close()
    } catch (e) {
      setError(e.message || 'Something went wrong.')
    } finally {
      setBusy(false)
    }
  }

  if (!authOpen) return null

  const isLogin = !editing && mode === 'login'

  return (
    <div className="fixed inset-0 z-50 grid place-items-center overflow-y-auto bg-slate-900/50 p-4 backdrop-blur-sm">
      <div className="w-full max-w-[520px] overflow-hidden rounded-3xl bg-white shadow-2xl">
        {/* header */}
        <div className="bg-gradient-to-b from-blue-50 to-white px-7 pb-5 pt-6">
          <div className="flex items-start justify-between">
            <div>
              <h3 className="text-xl font-extrabold text-slate-900">
                {editing ? 'Edit Student Profile' : isLogin ? 'Student Sign In' : 'Create Student Account'}
              </h3>
              <p className="text-xs font-semibold text-blue-600">
                Required before starting your MCQ exam
              </p>
            </div>
            <button
              onClick={close}
              className="grid h-9 w-9 place-items-center rounded-full border border-slate-200 bg-white text-slate-500 hover:bg-slate-50"
            >
              <X size={16} />
            </button>
          </div>

          {!isLogin && (
            <div className="mt-5 grid grid-cols-2 gap-3 text-xs font-bold">
              {[['Student Details', 1], ['Live Photo', 2]].map(([label, n]) => {
                const active = step === n
                const done = step > n
                return (
                  <div
                    key={n}
                    className={`flex items-center gap-2 rounded-xl px-4 py-2.5 ${
                      active
                        ? 'bg-blue-600 text-white'
                        : done
                        ? 'bg-emerald-50 text-emerald-700'
                        : 'bg-slate-100 text-slate-400'
                    }`}
                  >
                    <span
                      className={`grid h-5 w-5 place-items-center rounded-full text-[10px] ${
                        active ? 'bg-white/25' : done ? 'bg-emerald-200' : 'bg-slate-200'
                      }`}
                    >
                      {done ? <Check size={12} /> : n}
                    </span>
                    {label}
                  </div>
                )
              })}
            </div>
          )}
        </div>

        <div className="px-7 pb-7 pt-2">
          {/* LOGIN */}
          {isLogin && (
            <div className="space-y-4">
              <Field label="Email Address">
                <input type="email" className={inputCls} value={form.email} onChange={set('email')} />
              </Field>
              <Field label="Password">
                <input
                  type="password"
                  className={inputCls}
                  value={form.password}
                  onChange={set('password')}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                />
              </Field>
            </div>
          )}

          {/* STEP 1: DETAILS */}
          {!isLogin && step === 1 && (
            <div className="grid grid-cols-6 gap-4">
              <Field label="Full Name" className="col-span-3">
                <input className={inputCls} value={form.fullName} onChange={set('fullName')} />
              </Field>
              <Field label="Roll Number" className="col-span-3">
                <input className={inputCls} value={form.rollNo} onChange={set('rollNo')} />
              </Field>

              {!editing && (
                <>
                  <Field label="Email Address" className="col-span-6">
                    <input type="email" className={inputCls} value={form.email} onChange={set('email')} />
                  </Field>
                  <Field label="Password" className="col-span-6">
                    <input
                      type="password"
                      placeholder="Min. 8 characters"
                      className={inputCls}
                      value={form.password}
                      onChange={set('password')}
                    />
                  </Field>
                </>
              )}

              <Field label="Department" className="col-span-2">
                <input className={inputCls} value={form.department} onChange={set('department')} />
              </Field>
              <Field label="Section" className="col-span-2">
                <input className={inputCls} value={form.section} onChange={set('section')} />
              </Field>
              <Field label="Semester" className="col-span-2">
                <select className={inputCls} value={form.semester} onChange={set('semester')}>
                  {SEMESTERS.map((s) => (
                    <option key={s} value={s}>{s} Sem</option>
                  ))}
                </select>
              </Field>
            </div>
          )}

          {/* STEP 2: PHOTO */}
          {!isLogin && step === 2 && (
            <div className="rounded-2xl border border-dashed border-slate-300 bg-slate-50 p-6 text-center">
              {cameraOn ? (
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="mx-auto aspect-square w-52 -scale-x-100 rounded-2xl object-cover"
                  />
                  <div className="mt-4 flex justify-center gap-3">
                    <button onClick={snap} className="rounded-xl bg-blue-600 px-5 py-2.5 text-xs font-bold text-white">
                      Capture
                    </button>
                    <button onClick={stopCamera} className="rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-xs font-bold text-slate-700">
                      Cancel
                    </button>
                  </div>
                </>
              ) : preview ? (
                <>
                  <img src={preview} alt="preview" className="mx-auto aspect-square w-52 rounded-2xl object-cover" />
                  <button
                    onClick={retake}
                    className="mx-auto mt-4 flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700"
                  >
                    <RotateCcw size={14} /> Retake
                  </button>
                </>
              ) : (
                <>
                  <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-blue-100 text-blue-600">
                    <Camera size={30} />
                  </div>
                  <p className="mt-4 text-xs text-slate-500">
                    Capture a live verification photo or select from gallery.
                    {editing && ' Skip to keep your current photo.'}
                  </p>
                  <div className="mt-4 flex justify-center gap-3">
                    <button onClick={startCamera} className="flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-xs font-bold text-white">
                      <Camera size={14} /> Take Live Photo
                    </button>
                    <button onClick={() => fileRef.current?.click()} className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-xs font-bold text-slate-700">
                      <ImageIcon size={14} /> Choose Gallery
                    </button>
                  </div>
                  <input ref={fileRef} type="file" accept="image/*" hidden onChange={onGallery} />
                </>
              )}
            </div>
          )}

          {error && (
            <p className="mt-4 rounded-xl bg-red-50 px-4 py-2.5 text-xs font-semibold text-red-600">
              {error}
            </p>
          )}

          {/* FOOTER */}
          <div className="mt-6 flex items-center justify-between">
            {isLogin ? (
              <button onClick={() => { setMode('register'); setError('') }} className="text-xs font-bold text-blue-600 hover:underline">
                New here? Create account
              </button>
            ) : step === 1 ? (
              !editing ? (
                <button onClick={() => { setMode('login'); setError('') }} className="text-xs font-bold text-blue-600 hover:underline">
                  Have an account? Sign in
                </button>
              ) : (
                <button onClick={close} className="rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-600">
                  Cancel
                </button>
              )
            ) : (
              <button
                onClick={() => { stopCamera(); setStep(1); setError('') }}
                className="flex items-center gap-2 rounded-xl bg-slate-100 px-5 py-2.5 text-sm font-bold text-slate-600"
              >
                <ArrowLeft size={14} /> Back
              </button>
            )}

            {isLogin || step === 2 ? (
              <button
                onClick={submit}
                disabled={busy}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25 disabled:opacity-60"
              >
                {busy && <Loader2 size={14} className="animate-spin" />}
                {isLogin ? 'Sign In' : 'Confirm & Continue'}
              </button>
            ) : (
              <button
                onClick={goNext}
                className="flex items-center gap-2 rounded-xl bg-blue-600 px-6 py-2.5 text-sm font-bold text-white shadow-lg shadow-blue-600/25"
              >
                Next: Live Photo <ArrowRight size={14} />
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  )
}