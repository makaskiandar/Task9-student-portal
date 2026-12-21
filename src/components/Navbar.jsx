import { GraduationCap, RefreshCw } from 'lucide-react'
import ProfileDropdown from './ProfileDropdown'

export default function Navbar({ onRefresh }) {
  return (
    <header className="sticky top-0 z-30 border-b border-slate-100 bg-white/90 backdrop-blur">
      <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
        <div className="flex items-center gap-3">
          <div className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-slate-50">
            <GraduationCap size={22} className="text-blue-600" />
          </div>
          <div className="leading-tight">
            <h1 className="text-lg font-extrabold text-slate-900">
              MAHI <span className="text-blue-600">Exam Center</span>
            </h1>
            <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">
              Student Portal
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <button
            onClick={onRefresh}
            className="flex items-center gap-2 rounded-full bg-blue-50 px-4 py-2 text-xs font-semibold text-blue-700 hover:bg-blue-100"
          >
            <RefreshCw size={14} /> Refresh Exams
          </button>
          <ProfileDropdown />
        </div>
      </div>
    </header>
  )
}