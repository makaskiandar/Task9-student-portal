import { useState, useRef, useEffect } from 'react'
import { ChevronDown, UserRound, UserPen, LogOut } from 'lucide-react'
import { useAuth } from '../context/AuthContext'
import { photoUrl } from '../lib/appwrite'
export default function ProfileDropdown() {
  const { user, profile, logout, setAuthOpen } = useAuth()
  const [open, setOpen] = useState(false)
  const ref = useRef(null)

  useEffect(() => {
    const close = (e) => !ref.current?.contains(e.target) && setOpen(false)
    document.addEventListener('mousedown', close)
    return () => document.removeEventListener('mousedown', close)
  }, [])

  return (
    <div className="relative" ref={ref}>
      <button
        onClick={() => setOpen((o) => !o)}
        className="flex items-center gap-1 rounded-full bg-slate-100 p-1.5 pr-3"
      >
                {profile?.photoId ? (
          <img
            src={photoUrl(profile.photoId)}
            alt="profile"
            className="h-8 w-8 rounded-full object-cover ring-2 ring-blue-100"
          />
        ) : (
          <span className="grid h-8 w-8 place-items-center rounded-full bg-blue-100 text-blue-600">
            <UserRound size={18} />
          </span>
        )}
        <ChevronDown size={14} className="text-slate-400" />
      </button>

      {open && (
        <div className="absolute right-0 mt-2 w-64 rounded-2xl border border-slate-100 bg-white p-2 shadow-xl">
          <div className="flex items-center gap-3 border-b border-slate-100 px-3 py-2">
  {profile?.photoId && (
    <img src={photoUrl(profile.photoId, 80)} alt="" className="h-10 w-10 rounded-full object-cover" />
  )}
  <div>
    <p className="text-sm font-bold text-slate-900">
      {user ? profile?.fullName || user.name : 'Student Login'}
    </p>
    <p className="text-xs text-slate-400">
      {user ? `Roll #${profile?.rollNo ?? '—'}` : 'Not signed in'}
    </p>
  </div>
</div>

          <button
            onClick={() => { setAuthOpen(true); setOpen(false) }}
            className="mt-1 flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
          >
            <UserPen size={16} className="text-blue-600" />
            {user ? 'Edit Student Profile' : 'Sign In / Create Profile'}
          </button>

          {user && (
            <button
              onClick={logout}
              className="flex w-full items-center gap-2 rounded-xl px-3 py-2 text-sm font-medium text-red-600 hover:bg-red-50"
            >
              <LogOut size={16} /> Log out
            </button>
          )}
        </div>
      )}
    </div>
  )
}