import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { jobApi } from '../api'
import { Plus, Briefcase, MapPin, Clock, ChevronRight, Trash2, X, Loader2 } from 'lucide-react'

const SKILL_SUGGESTIONS = [
  'Python', 'Java', 'JavaScript', 'TypeScript', 'React', 'Angular', 'Vue',
  'Spring Boot', 'Node.js', 'SQL', 'MySQL', 'PostgreSQL', 'MongoDB', 'Docker',
  'Kubernetes', 'AWS', 'Azure', 'GCP', 'Git', 'REST API', 'Machine Learning',
  'TensorFlow', 'PyTorch', 'LangChain', 'Agile', 'Scrum', 'CI/CD'
]

function JobModal({ job, onClose, onSaved }) {
  const editing = !!job
  const [form, setForm] = useState(job ? {
    title: job.title, description: job.description || '',
    department: job.department || '', location: job.location || '',
    minExperience: job.minExperience || '', educationRequirement: job.educationRequirement || '',
    requiredSkillsJson: job.requiredSkillsJson || '[]', status: job.status || 'ACTIVE'
  } : {
    title: '', description: '', department: '', location: '',
    minExperience: '', educationRequirement: '', requiredSkillsJson: '[]', status: 'ACTIVE'
  })
  const [skills, setSkills] = useState(() => {
    try { return JSON.parse(form.requiredSkillsJson) } catch { return [] }
  })
  const [skillInput, setSkillInput] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const addSkill = (s) => {
    const val = s.trim()
    if (val && !skills.includes(val)) setSkills(prev => [...prev, val])
    setSkillInput('')
  }

  const removeSkill = (s) => setSkills(prev => prev.filter(x => x !== s))

  const handleSubmit = async (e) => {
    e.preventDefault()
    setLoading(true); setError('')
    const payload = {
      ...form,
      minExperience: form.minExperience ? parseInt(form.minExperience) : null,
      requiredSkillsJson: JSON.stringify(skills)
    }
    try {
      if (editing) await jobApi.update(job.id, payload)
      else await jobApi.create(payload)
      onSaved()
    } catch (err) {
      setError(err.response?.data?.error || 'Failed to save job')
    } finally { setLoading(false) }
  }

  const filtered = SKILL_SUGGESTIONS.filter(s =>
    skillInput && s.toLowerCase().includes(skillInput.toLowerCase()) && !skills.includes(s)
  ).slice(0, 6)

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-lg p-6 max-h-[90vh] overflow-y-auto">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-slate-900">{editing ? 'Edit Job' : 'New Job'}</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="label">Job Title *</label>
            <input className="input" placeholder="Senior Full Stack Engineer" value={form.title}
              onChange={e => setForm(f => ({ ...f, title: e.target.value }))} required />
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Department</label>
              <input className="input" placeholder="Engineering" value={form.department}
                onChange={e => setForm(f => ({ ...f, department: e.target.value }))} />
            </div>
            <div>
              <label className="label">Location</label>
              <input className="input" placeholder="Remote / Bengaluru" value={form.location}
                onChange={e => setForm(f => ({ ...f, location: e.target.value }))} />
            </div>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="label">Min Experience (years)</label>
              <input type="number" className="input" placeholder="3" value={form.minExperience}
                onChange={e => setForm(f => ({ ...f, minExperience: e.target.value }))} min={0} max={30} />
            </div>
            <div>
              <label className="label">Education Requirement</label>
              <select className="input" value={form.educationRequirement}
                onChange={e => setForm(f => ({ ...f, educationRequirement: e.target.value }))}>
                <option value="">Any</option>
                <option value="high school">High School</option>
                <option value="associate">Associate</option>
                <option value="bachelor">Bachelor's</option>
                <option value="master">Master's</option>
                <option value="phd">PhD</option>
              </select>
            </div>
          </div>
          <div>
            <label className="label">Job Description *</label>
            <textarea className="input min-h-[100px] resize-none" placeholder="Describe the role, responsibilities, and requirements..."
              value={form.description} onChange={e => setForm(f => ({ ...f, description: e.target.value }))} required />
          </div>

          {/* Skills */}
          <div>
            <label className="label">Required Skills</label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {skills.map(s => (
                <span key={s} className="badge bg-brand-50 text-brand-700 px-2 py-1 flex items-center gap-1">
                  {s}
                  <button type="button" onClick={() => removeSkill(s)} className="hover:text-brand-900">
                    <X size={10} />
                  </button>
                </span>
              ))}
            </div>
            <div className="relative">
              <input className="input" placeholder="Type a skill and press Enter…"
                value={skillInput}
                onChange={e => setSkillInput(e.target.value)}
                onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addSkill(skillInput) } }} />
              {filtered.length > 0 && (
                <div className="absolute top-full mt-1 left-0 right-0 bg-white border border-slate-200 rounded-lg shadow-md z-10">
                  {filtered.map(s => (
                    <button key={s} type="button" onClick={() => addSkill(s)}
                      className="w-full text-left px-3 py-2 text-sm hover:bg-slate-50 transition-colors">
                      {s}
                    </button>
                  ))}
                </div>
              )}
            </div>
          </div>

          <div>
            <label className="label">Status</label>
            <select className="input" value={form.status}
              onChange={e => setForm(f => ({ ...f, status: e.target.value }))}>
              <option value="ACTIVE">Active</option>
              <option value="DRAFT">Draft</option>
              <option value="CLOSED">Closed</option>
            </select>
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-3 pt-1">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2" disabled={loading}>
              {loading && <Loader2 size={13} className="animate-spin" />}
              {editing ? 'Save Changes' : 'Create Job'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

const STATUS_STYLES = {
  ACTIVE: 'bg-green-100 text-green-700',
  DRAFT: 'bg-amber-100 text-amber-700',
  CLOSED: 'bg-slate-100 text-slate-500',
}

export default function JobsPage() {
  const [jobs, setJobs] = useState([])
  const [loading, setLoading] = useState(true)
  const [modal, setModal] = useState(null) // null | 'new' | job object

  const fetchJobs = useCallback(() => {
    setLoading(true)
    jobApi.getAll().then(r => setJobs(r.data)).finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchJobs() }, [fetchJobs])

  const handleDelete = async (id, e) => {
    e.preventDefault()
    if (!confirm('Delete this job?')) return
    await jobApi.delete(id)
    fetchJobs()
  }

  const handleSaved = () => {
    setModal(null)
    fetchJobs()
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Jobs</h1>
          <p className="text-sm text-slate-500 mt-0.5">{jobs.length} total</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setModal('new')}>
          <Plus size={15} /> New Job
        </button>
      </div>

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-slate-400" /></div>
      ) : jobs.length === 0 ? (
        <div className="card p-12 text-center">
          <Briefcase size={32} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No jobs yet</p>
          <p className="text-sm text-slate-400 mt-1">Create a job to start screening candidates</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {jobs.map(j => {
            let reqSkills = []
            try { reqSkills = JSON.parse(j.requiredSkillsJson || '[]') } catch {}
            return (
              <div key={j.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
                <div className="w-9 h-9 rounded-lg bg-purple-100 flex items-center justify-center flex-shrink-0">
                  <Briefcase size={15} className="text-purple-600" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <p className="text-sm font-medium text-slate-900">{j.title}</p>
                    <span className={`badge ${STATUS_STYLES[j.status] || STATUS_STYLES.DRAFT}`}>{j.status}</span>
                  </div>
                  <div className="flex items-center gap-3 mt-0.5 flex-wrap">
                    {j.department && <span className="text-xs text-slate-500">{j.department}</span>}
                    {j.location && <span className="flex items-center gap-1 text-xs text-slate-400"><MapPin size={10} />{j.location}</span>}
                    {j.minExperience && <span className="flex items-center gap-1 text-xs text-slate-400"><Clock size={10} />{j.minExperience}y exp</span>}
                  </div>
                  {reqSkills.length > 0 && (
                    <div className="flex flex-wrap gap-1 mt-1.5">
                      {reqSkills.slice(0, 5).map(s => (
                        <span key={s} className="badge bg-slate-100 text-slate-500 text-[10px]">{s}</span>
                      ))}
                      {reqSkills.length > 5 && <span className="text-[10px] text-slate-400">+{reqSkills.length - 5} more</span>}
                    </div>
                  )}
                </div>
                <div className="flex items-center gap-2 flex-shrink-0">
                  <Link to={`/screening/${j.id}`}
                    className="btn-primary py-1.5 text-xs flex items-center gap-1.5">
                    Screen <ChevronRight size={12} />
                  </Link>
                  <button onClick={() => setModal(j)} className="btn-secondary py-1.5 text-xs">Edit</button>
                  <button onClick={e => handleDelete(j.id, e)}
                    className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-slate-400 transition-colors">
                    <Trash2 size={14} />
                  </button>
                </div>
              </div>
            )
          })}
        </div>
      )}

      {modal && (
        <JobModal
          job={modal === 'new' ? null : modal}
          onClose={() => setModal(null)}
          onSaved={handleSaved}
        />
      )}
    </div>
  )
}
