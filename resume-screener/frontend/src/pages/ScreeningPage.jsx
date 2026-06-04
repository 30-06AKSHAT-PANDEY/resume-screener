import { useState, useEffect, useCallback } from 'react'
import { useParams, Link } from 'react-router-dom'
import { jobApi, screeningApi } from '../api'
import {
  ArrowLeft, Play, Loader2, Trophy, Star, ChevronDown, ChevronUp,
  MessageSquare, CheckCircle, XCircle, AlertCircle, RefreshCw
} from 'lucide-react'
import { RadialBarChart, RadialBar, ResponsiveContainer, Tooltip } from 'recharts'

function ScoreRing({ score }) {
  const color = score >= 75 ? '#22c55e' : score >= 50 ? '#f59e0b' : '#ef4444'
  const data = [{ value: score, fill: color }]
  return (
    <div className="relative w-16 h-16 flex-shrink-0">
      <ResponsiveContainer width="100%" height="100%">
        <RadialBarChart innerRadius="65%" outerRadius="100%" data={data}
          startAngle={90} endAngle={-270} barSize={6}>
          <RadialBar dataKey="value" cornerRadius={4} background={{ fill: '#f1f5f9' }} />
        </RadialBarChart>
      </ResponsiveContainer>
      <span className="absolute inset-0 flex items-center justify-center text-sm font-bold" style={{ color }}>
        {Math.round(score)}
      </span>
    </div>
  )
}

function ScoreBar({ label, value, color = 'bg-brand-500' }) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-500 mb-1">
        <span>{label}</span><span>{Math.round(value)}%</span>
      </div>
      <div className="h-1.5 bg-slate-100 rounded-full overflow-hidden">
        <div className={`h-full rounded-full ${color} transition-all duration-500`} style={{ width: `${value}%` }} />
      </div>
    </div>
  )
}

function CandidateRow({ match, rank, jobId }) {
  const [expanded, setExpanded] = useState(false)
  const [questions, setQuestions] = useState([])
  const [loadingQ, setLoadingQ] = useState(false)
  const [qError, setQError] = useState('')

  const { candidate } = match
  let matchedSkills = [], missingSkills = []
  try { matchedSkills = JSON.parse(match.matchedSkillsJson || '[]') } catch {}
  try { missingSkills = JSON.parse(match.missingSkillsJson || '[]') } catch {}

  const handleGenerateQuestions = async () => {
    setLoadingQ(true); setQError('')
    try {
      const res = await screeningApi.generateQuestions(jobId, candidate.id)
      setQuestions(res.data.questions || [])
    } catch {
      setQError('Failed to generate questions. Check AI bridge connection.')
    } finally { setLoadingQ(false) }
  }

  const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : rank === 3 ? '🥉' : null

  const CATEGORY_COLORS = {
    technical: 'bg-blue-50 text-blue-700',
    behavioral: 'bg-purple-50 text-purple-700',
    'skill-gap': 'bg-amber-50 text-amber-700',
    experience: 'bg-green-50 text-green-700',
    general: 'bg-slate-100 text-slate-600',
  }

  return (
    <div className="border-b border-slate-100 last:border-0">
      {/* Main row */}
      <div className="flex items-center gap-4 px-5 py-4">
        <div className="w-7 text-center text-sm font-semibold text-slate-400 flex-shrink-0">
          {medal || `#${rank}`}
        </div>
        <ScoreRing score={match.totalScore} />
        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2">
            <p className="text-sm font-semibold text-slate-900">{candidate.name}</p>
            {candidate.yearsExperience && (
              <span className="badge bg-slate-100 text-slate-500">{candidate.yearsExperience}y</span>
            )}
          </div>
          <p className="text-xs text-slate-500 mt-0.5">{candidate.email}</p>
          <div className="flex flex-wrap gap-1 mt-2">
            {matchedSkills.slice(0, 4).map(s => (
              <span key={s} className="badge bg-green-50 text-green-700 text-[10px]">✓ {s}</span>
            ))}
            {missingSkills.slice(0, 3).map(s => (
              <span key={s} className="badge bg-red-50 text-red-600 text-[10px]">✗ {s}</span>
            ))}
            {(matchedSkills.length + missingSkills.length) > 7 && (
              <span className="text-[10px] text-slate-400">…more</span>
            )}
          </div>
        </div>
        <div className="flex-shrink-0 flex items-center gap-2">
          <div className="text-right hidden sm:block">
            <p className="text-xs text-slate-400">Skills match</p>
            <p className="text-sm font-semibold text-slate-700">{Math.round(match.skillsScore)}%</p>
          </div>
          <button onClick={() => setExpanded(x => !x)}
            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 transition-colors">
            {expanded ? <ChevronUp size={16} /> : <ChevronDown size={16} />}
          </button>
        </div>
      </div>

      {/* Expanded panel */}
      {expanded && (
        <div className="px-5 pb-5 bg-slate-50 border-t border-slate-100">
          <div className="pt-4 grid grid-cols-1 sm:grid-cols-2 gap-6">
            {/* Score breakdown */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-3 uppercase tracking-wide">Score Breakdown</p>
              <div className="space-y-2.5">
                <ScoreBar label="Semantic Match (40%)" value={match.semanticScore} color="bg-brand-500" />
                <ScoreBar label="Skills Overlap (30%)" value={match.skillsScore} color="bg-purple-500" />
                <ScoreBar label="Experience (20%)" value={match.experienceScore} color="bg-amber-500" />
                <ScoreBar label="Education (10%)" value={match.educationScore} color="bg-green-500" />
              </div>
            </div>

            {/* Skills detail */}
            <div>
              <p className="text-xs font-semibold text-slate-700 mb-3 uppercase tracking-wide">Skill Analysis</p>
              {matchedSkills.length > 0 && (
                <div className="mb-2">
                  <p className="text-xs text-green-600 mb-1 flex items-center gap-1"><CheckCircle size={11} /> Matched ({matchedSkills.length})</p>
                  <div className="flex flex-wrap gap-1">
                    {matchedSkills.map(s => <span key={s} className="badge bg-green-50 text-green-700 text-[10px]">{s}</span>)}
                  </div>
                </div>
              )}
              {missingSkills.length > 0 && (
                <div>
                  <p className="text-xs text-red-600 mb-1 flex items-center gap-1"><XCircle size={11} /> Missing ({missingSkills.length})</p>
                  <div className="flex flex-wrap gap-1">
                    {missingSkills.map(s => <span key={s} className="badge bg-red-50 text-red-600 text-[10px]">{s}</span>)}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Interview Questions */}
          <div className="mt-5">
            <div className="flex items-center justify-between mb-3">
              <p className="text-xs font-semibold text-slate-700 uppercase tracking-wide flex items-center gap-1.5">
                <MessageSquare size={12} /> Interview Questions
              </p>
              <button onClick={handleGenerateQuestions} disabled={loadingQ}
                className="btn-primary py-1 px-3 text-xs flex items-center gap-1.5">
                {loadingQ ? <><Loader2 size={11} className="animate-spin" /> Generating…</> : <><Star size={11} /> Generate with AI</>}
              </button>
            </div>
            {qError && <p className="text-xs text-red-600 mb-2">{qError}</p>}
            {questions.length > 0 && (
              <div className="space-y-2">
                {questions.map((q, i) => (
                  <div key={i} className="bg-white border border-slate-200 rounded-lg px-4 py-3">
                    <div className="flex items-start gap-2">
                      <span className="text-xs font-bold text-slate-400 mt-0.5 flex-shrink-0">Q{i + 1}</span>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm text-slate-800">{q.question}</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <span className={`badge text-[10px] ${CATEGORY_COLORS[q.category] || CATEGORY_COLORS.general}`}>
                            {q.category}
                          </span>
                          {q.difficulty && (
                            <span className="flex gap-0.5">
                              {Array.from({ length: 5 }).map((_, d) => (
                                <span key={d} className={`text-[10px] ${d < q.difficulty ? 'text-amber-400' : 'text-slate-200'}`}>★</span>
                              ))}
                            </span>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  )
}

export default function ScreeningPage() {
  const { jobId } = useParams()
  const [job, setJob] = useState(null)
  const [matches, setMatches] = useState([])
  const [loading, setLoading] = useState(true)
  const [screening, setScreening] = useState(false)
  const [error, setError] = useState('')

  const fetchData = useCallback(async () => {
    setLoading(true)
    try {
      const [jobRes, rankRes] = await Promise.all([
        jobApi.getById(jobId),
        screeningApi.getRankings(jobId)
      ])
      setJob(jobRes.data)
      setMatches(rankRes.data)
    } catch { /* job might not have been screened yet */ } finally { setLoading(false) }
  }, [jobId])

  useEffect(() => { fetchData() }, [fetchData])

  const handleScreen = async () => {
    setScreening(true); setError('')
    try {
      const res = await screeningApi.screenJob(jobId)
      setMatches(res.data.matches || [])
    } catch (err) {
      setError(err.response?.data?.error || 'Screening failed. Is the Python bridge running?')
    } finally { setScreening(false) }
  }

  if (loading) return (
    <div className="flex justify-center py-24"><Loader2 className="animate-spin text-slate-400" /></div>
  )

  return (
    <div className="p-8">
      <Link to="/jobs" className="flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800 mb-5 transition-colors">
        <ArrowLeft size={14} /> Back to Jobs
      </Link>

      {/* Job header */}
      {job && (
        <div className="card p-5 mb-5">
          <div className="flex items-start justify-between gap-4 flex-wrap">
            <div>
              <h1 className="text-xl font-bold text-slate-900">{job.title}</h1>
              <p className="text-sm text-slate-500 mt-0.5">
                {[job.department, job.location].filter(Boolean).join(' · ')}
                {job.minExperience ? ` · ${job.minExperience}y exp` : ''}
              </p>
            </div>
            <button onClick={handleScreen} disabled={screening}
              className="btn-primary flex items-center gap-2">
              {screening
                ? <><Loader2 size={14} className="animate-spin" /> Screening…</>
                : matches.length > 0
                  ? <><RefreshCw size={14} /> Re-screen</>
                  : <><Play size={14} /> Run AI Screening</>}
            </button>
          </div>
          {error && (
            <div className="flex items-center gap-2 mt-3 text-sm text-amber-700 bg-amber-50 px-3 py-2 rounded-lg">
              <AlertCircle size={14} /> {error}
            </div>
          )}
        </div>
      )}

      {/* Results */}
      {matches.length === 0 ? (
        <div className="card p-14 text-center">
          <Trophy size={32} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No results yet</p>
          <p className="text-sm text-slate-400 mt-1">Click "Run AI Screening" to rank candidates for this job</p>
        </div>
      ) : (
        <div className="card">
          <div className="flex items-center justify-between px-5 py-3 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">
              Ranked Candidates
              <span className="ml-2 badge bg-slate-100 text-slate-500">{matches.length}</span>
            </h2>
            <p className="text-xs text-slate-400">Click a row to expand score details & generate interview questions</p>
          </div>
          <div>
            {matches.map((match, i) => (
              <CandidateRow key={match.id} match={match} rank={i + 1} jobId={jobId} />
            ))}
          </div>
        </div>
      )}
    </div>
  )
}
