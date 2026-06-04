import { useState, useEffect } from 'react'
import { Link } from 'react-router-dom'
import { candidateApi, jobApi } from '../api'
import { Users, Briefcase, TrendingUp, Clock, ArrowRight } from 'lucide-react'

export default function DashboardPage() {
  const [stats, setStats] = useState({ candidates: 0, jobs: 0 })
  const [recentCandidates, setRecentCandidates] = useState([])
  const [activeJobs, setActiveJobs] = useState([])

  useEffect(() => {
    Promise.all([candidateApi.getAll(), jobApi.getActive()]).then(([c, j]) => {
      const candidates = c.data
      const jobs = j.data
      setStats({ candidates: candidates.length, jobs: jobs.length })
      setRecentCandidates(candidates.slice(-5).reverse())
      setActiveJobs(jobs.slice(0, 5))
    }).catch(() => {})
  }, [])

  const statCards = [
    { label: 'Total Candidates', value: stats.candidates, icon: Users, color: 'text-blue-600 bg-blue-50' },
    { label: 'Active Jobs', value: stats.jobs, icon: Briefcase, color: 'text-purple-600 bg-purple-50' },
    { label: 'Avg Match Score', value: '—', icon: TrendingUp, color: 'text-green-600 bg-green-50' },
    { label: 'Processing', value: '0', icon: Clock, color: 'text-amber-600 bg-amber-50' },
  ]

  return (
    <div className="p-8">
      <div className="mb-8">
        <h1 className="text-2xl font-bold text-slate-900">Dashboard</h1>
        <p className="text-slate-500 text-sm mt-1">AI-powered resume screening overview</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {statCards.map(({ label, value, icon: Icon, color }) => (
          <div key={label} className="card p-5">
            <div className={`w-10 h-10 rounded-xl flex items-center justify-center mb-3 ${color}`}>
              <Icon size={18} />
            </div>
            <p className="text-2xl font-bold text-slate-900">{value}</p>
            <p className="text-xs text-slate-500 mt-0.5">{label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Candidates */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Recent Candidates</h2>
            <Link to="/candidates" className="text-xs text-brand-600 flex items-center gap-1 hover:underline">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {recentCandidates.length === 0 && (
              <p className="text-sm text-slate-400 px-5 py-6 text-center">No candidates yet</p>
            )}
            {recentCandidates.map(c => (
              <Link key={c.id} to={`/candidates/${c.id}`}
                className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <div className="w-8 h-8 rounded-full bg-brand-100 flex items-center justify-center text-xs font-semibold text-brand-700 flex-shrink-0">
                  {c.name?.charAt(0) || '?'}
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{c.name}</p>
                  <p className="text-xs text-slate-500 truncate">{c.email}</p>
                </div>
                {c.yearsExperience && (
                  <span className="ml-auto badge bg-slate-100 text-slate-600">{c.yearsExperience}y exp</span>
                )}
              </Link>
            ))}
          </div>
        </div>

        {/* Active Jobs */}
        <div className="card">
          <div className="flex items-center justify-between px-5 py-4 border-b border-slate-100">
            <h2 className="text-sm font-semibold text-slate-900">Active Jobs</h2>
            <Link to="/jobs" className="text-xs text-brand-600 flex items-center gap-1 hover:underline">
              View all <ArrowRight size={12} />
            </Link>
          </div>
          <div className="divide-y divide-slate-50">
            {activeJobs.length === 0 && (
              <p className="text-sm text-slate-400 px-5 py-6 text-center">No active jobs yet</p>
            )}
            {activeJobs.map(j => (
              <Link key={j.id} to={`/screening/${j.id}`}
                className="flex items-center gap-3 px-5 py-3 hover:bg-slate-50 transition-colors">
                <div className="w-8 h-8 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <Briefcase size={14} className="text-purple-600" />
                </div>
                <div className="min-w-0">
                  <p className="text-sm font-medium text-slate-900 truncate">{j.title}</p>
                  <p className="text-xs text-slate-500 truncate">{j.department || j.location || 'No details'}</p>
                </div>
                <span className="ml-auto badge bg-green-100 text-green-700">Active</span>
              </Link>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
