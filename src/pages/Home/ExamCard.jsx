import { CheckCircle2, ListChecks, Play, Trophy } from 'lucide-react'
import { photoUrl } from '../../lib/appwrite'

export default function ExamCard({ exam, result, onStart, onViewResult }) {
  return (
    <div className="relative w-full max-w-sm rounded-3xl border border-slate-100 bg-white p-5 shadow-sm">
      {result && (
        <span className="absolute right-4 top-4 flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-emerald-700">
          <CheckCircle2 size={12} /> Submitted
        </span>
      )}

      <div className="flex items-center gap-3">
        {exam.teacherPhotoId && (
          <img src={photoUrl(exam.teacherPhotoId, 96)} alt="" className="h-11 w-11 rounded-full object-cover" />
        )}
        <div>
          <p className="text-[10px] font-bold uppercase tracking-widest text-blue-600">Uploaded by</p>
          <p className="font-bold text-slate-900">{exam.teacherName}</p>
        </div>
      </div>

      <hr className="my-4 border-slate-100" />

      <h3 className="text-lg font-extrabold text-slate-900">{exam.title}</h3>
      <div className="mt-3 flex flex-wrap gap-2 text-xs font-semibold">
        <span className="rounded-lg bg-blue-50 px-2.5 py-1 text-blue-700">{exam.section}</span>
        <span className="flex items-center gap-1 rounded-lg bg-indigo-50 px-2.5 py-1 text-indigo-700">
          <ListChecks size={12} /> {exam.questionCount} MCQs
        </span>
        <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-slate-600">{exam.semester} Semester</span>
      </div>

      {result ? (
        <>
          <div className="mt-5 flex items-center justify-center gap-2 rounded-2xl bg-emerald-50 py-3 text-sm font-bold text-emerald-700">
            <CheckCircle2 size={16} /> Exam Submitted • {result.score}/{result.total}
          </div>
          <button
            onClick={() => onViewResult(result)}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-2xl border border-slate-200 py-2.5 text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            <Trophy size={14} /> View Result
          </button>
        </>
      ) : (
        <button
          onClick={() => onStart(exam)}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-2xl bg-gradient-to-r from-blue-600 to-indigo-600 py-3 text-sm font-bold text-white hover:opacity-95"
        >
          <Play size={14} fill="currentColor" /> Start Exam (Fullscreen)
        </button>
      )}
    </div>
  )
}