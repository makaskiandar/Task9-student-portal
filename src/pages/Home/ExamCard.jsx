import { Play, ListChecks } from 'lucide-react'

export default function ExamCard({ exam, onStart }) {
  return (
    <div className="w-full max-w-sm rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
      <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">
        Uploaded by
      </p>
      <p className="font-bold text-slate-900">{exam.teacherName}</p>

      <hr className="my-4 border-slate-100" />

      <h3 className="text-lg font-extrabold text-slate-900">{exam.title}</h3>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700">{exam.subject}</span>
        <span className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
          <ListChecks size={12} /> {exam.questionCount} MCQs
        </span>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">
          {exam.semester} Semester
        </span>
      </div>

      <button
        onClick={() => onStart(exam)}
        className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white hover:opacity-95"
      >
        <Play size={14} fill="currentColor" /> Start Exam (Fullscreen)
      </button>
    </div>
  )
}