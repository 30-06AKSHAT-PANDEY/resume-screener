import { useState, useEffect } from 'react'
import { useParams, Link } from 'react-router-dom'
import { candidateApi } from '../api'
import { ArrowLeft, Mail, Phone, Briefcase, GraduationCap, Tag, Loader2 } from 'lucide-react'

export default function CandidateDetailPage() {
  const { id } = useParams()
  const [candidate, setCandidate] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    candidateApi.getById(id)
      .then(r => setCandidate(r.data))
      .finally(() => setLoading(false))
  }, [id])

  if (loading) return (
    <div className="flex justify-center py-24"><Loader2 className="animate-spin text-slate-400" /></div>
  )
  if (!candidate) return (
    <div className="p-8 text-slate-500">Candidate not found.</div>
  )

  const skills = candidate.skills || []

  return (
    <div className="p-8 max-w-3xl">
      <Link to="/candidates" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-6 transition-colors">
        <ArrowLeft size={14} /> Back to Candidates
      </Link>

      {/* Header */}
      <div className="card p-6 mb-4 flex items-start gap-4">
        <div className="w-14 h-14 rounded-full bg-brand-100 flex items-center justify-center text-xl font-bold text-brand-700 flex-shrink-0">
          {candidate.name?.charAt(0) || '?'}
        </div>
        <div className="flex-1 min-w-0">
          <h1 className="text-xl font-bold text-slate-900">{candidate.name}</h1>
          <div className="flex flex-wrap gap-3 mt-2">
            {candidate.email && (
              <span className="flex items-center gap-1.5 text-sm text-slate-500">
                <Mail size={13} /> {candidate.email}
              </span>
            )}
            {candidate.phone && (
              <span className="flex items-center gap-1.5 text-sm text-slate-500">
                <Phone size={13} /> {candidate.phone}
              </span>
            )}
          </div>
          <div className="flex flex-wrap gap-2 mt-3">
            {candidate.yearsExperience != null && (
              <span className="badge bg-slate-100 text-slate-700 flex items-center gap-1">
                <Briefcase size={11} /> {candidate.yearsExperience} years experience
              </span>
            )}
            {candidate.educationLevel && (
              <span className="badge bg-blue-50 text-blue-700 flex items-center gap-1">
                <GraduationCap size={11} /> {candidate.educationLevel}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Skills */}
      <div className="card p-5 mb-4">
        <h2 className="text-sm font-semibold text-slate-900 mb-3 flex items-center gap-2">
          <Tag size={14} /> Extracted Skills
          <span className="badge bg-slate-100 text-slate-500">{skills.length}</span>
        </h2>
        {skills.length === 0 ? (
          <p className="text-sm text-slate-400">Skills are being extracted in the background…</p>
        ) : (
          <div className="flex flex-wrap gap-2">
            {skills.map((s, i) => (
              <span key={i} className="badge bg-brand-50 text-brand-700 px-2.5 py-1 text-xs">
                {s.skillName}
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Raw Resume Text */}
      <div className="card p-5">
        <h2 className="text-sm font-semibold text-slate-900 mb-3">Resume Text</h2>
        {candidate.rawText ? (
          <pre className="text-xs text-slate-600 whitespace-pre-wrap leading-relaxed max-h-72 overflow-y-auto font-mono bg-slate-50 rounded-lg p-4">
            {candidate.rawText}
          </pre>
        ) : (
          <p className="text-sm text-slate-400">No text extracted yet.</p>
        )}
      </div>
    </div>
  )
}
