import { useState, useEffect, useCallback } from 'react'
import { Link } from 'react-router-dom'
import { useDropzone } from 'react-dropzone'
import { candidateApi } from '../api'
import { Upload, Trash2, Eye, FileText, Loader2, X, CheckCircle } from 'lucide-react'

function UploadModal({ onClose, onSuccess }) {
  const [form, setForm] = useState({ name: '', email: '', phone: '' })
  const [file, setFile] = useState(null)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept: { 'application/pdf': ['.pdf'], 'application/vnd.openxmlformats-officedocument.wordprocessingml.document': ['.docx'] },
    maxFiles: 1,
    onDrop: files => setFile(files[0])
  })

  const handleSubmit = async (e) => {
    e.preventDefault()
    if (!file) { setError('Please select a resume file'); return }
    setLoading(true); setError('')
    try {
      const fd = new FormData()
      fd.append('file', file)
      fd.append('name', form.name)
      fd.append('email', form.email)
      if (form.phone) fd.append('phone', form.phone)
      await candidateApi.upload(fd)
      onSuccess()
    } catch (err) {
      setError(err.response?.data?.error || 'Upload failed')
    } finally { setLoading(false) }
  }

  return (
    <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
      <div className="card w-full max-w-md p-6">
        <div className="flex items-center justify-between mb-5">
          <h2 className="font-semibold text-slate-900">Upload Resume</h2>
          <button onClick={onClose} className="p-1 hover:bg-slate-100 rounded-lg"><X size={16} /></button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div {...getRootProps()} className={`border-2 border-dashed rounded-xl p-6 text-center cursor-pointer transition-colors ${isDragActive ? 'border-brand-500 bg-brand-50' : 'border-slate-200 hover:border-brand-300'}`}>
            <input {...getInputProps()} />
            {file ? (
              <div className="flex items-center gap-2 justify-center text-sm text-slate-700">
                <FileText size={16} className="text-brand-600" />
                <span className="font-medium">{file.name}</span>
                <span className="text-slate-400">({(file.size / 1024).toFixed(0)} KB)</span>
              </div>
            ) : (
              <div>
                <Upload size={20} className="mx-auto text-slate-400 mb-2" />
                <p className="text-sm text-slate-600">Drop PDF or DOCX here</p>
                <p className="text-xs text-slate-400 mt-1">or click to browse</p>
              </div>
            )}
          </div>

          <div>
            <label className="label">Full name *</label>
            <input className="input" placeholder="Jane Smith" value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Email *</label>
            <input type="email" className="input" placeholder="jane@example.com" value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))} required />
          </div>
          <div>
            <label className="label">Phone</label>
            <input className="input" placeholder="+91 98765 43210" value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))} />
          </div>

          {error && <p className="text-sm text-red-600 bg-red-50 px-3 py-2 rounded-lg">{error}</p>}

          <div className="flex gap-3">
            <button type="button" onClick={onClose} className="btn-secondary flex-1">Cancel</button>
            <button type="submit" className="btn-primary flex-1 flex items-center justify-center gap-2" disabled={loading}>
              {loading ? <><Loader2 size={14} className="animate-spin" /> Uploading...</> : 'Upload'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}

export default function CandidatesPage() {
  const [candidates, setCandidates] = useState([])
  const [loading, setLoading] = useState(true)
  const [showUpload, setShowUpload] = useState(false)
  const [uploadSuccess, setUploadSuccess] = useState(false)

  const fetchCandidates = useCallback(() => {
    setLoading(true)
    candidateApi.getAll().then(r => setCandidates(r.data)).finally(() => setLoading(false))
  }, [])

  useEffect(() => { fetchCandidates() }, [fetchCandidates])

  const handleDelete = async (id, e) => {
    e.preventDefault()
    if (!confirm('Delete this candidate?')) return
    await candidateApi.delete(id)
    fetchCandidates()
  }

  const handleUploadSuccess = () => {
    setShowUpload(false)
    setUploadSuccess(true)
    fetchCandidates()
    setTimeout(() => setUploadSuccess(false), 4000)
  }

  return (
    <div className="p-8">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Candidates</h1>
          <p className="text-sm text-slate-500 mt-0.5">{candidates.length} total</p>
        </div>
        <button className="btn-primary flex items-center gap-2" onClick={() => setShowUpload(true)}>
          <Upload size={15} /> Upload Resume
        </button>
      </div>

      {uploadSuccess && (
        <div className="flex items-center gap-2 bg-green-50 text-green-700 px-4 py-3 rounded-xl mb-4 text-sm">
          <CheckCircle size={16} /> Resume uploaded! AI is processing it in the background.
        </div>
      )}

      {loading ? (
        <div className="flex justify-center py-20"><Loader2 className="animate-spin text-slate-400" /></div>
      ) : candidates.length === 0 ? (
        <div className="card p-12 text-center">
          <Upload size={32} className="mx-auto text-slate-300 mb-3" />
          <p className="text-slate-500 font-medium">No candidates yet</p>
          <p className="text-sm text-slate-400 mt-1">Upload the first resume to get started</p>
        </div>
      ) : (
        <div className="card divide-y divide-slate-100">
          {candidates.map(c => (
            <div key={c.id} className="flex items-center gap-4 px-5 py-4 hover:bg-slate-50 transition-colors">
              <div className="w-9 h-9 rounded-full bg-brand-100 flex items-center justify-center text-sm font-semibold text-brand-700 flex-shrink-0">
                {c.name?.charAt(0) || '?'}
              </div>
              <div className="min-w-0 flex-1">
                <p className="text-sm font-medium text-slate-900">{c.name}</p>
                <p className="text-xs text-slate-500">{c.email}</p>
              </div>
              <div className="flex items-center gap-2 flex-shrink-0">
                {c.yearsExperience && <span className="badge bg-slate-100 text-slate-600">{c.yearsExperience}y exp</span>}
                {c.educationLevel && <span className="badge bg-blue-50 text-blue-600 hidden sm:inline-flex">{c.educationLevel}</span>}
                <Link to={`/candidates/${c.id}`} className="btn-secondary py-1.5 flex items-center gap-1.5 text-xs">
                  <Eye size={13} /> View
                </Link>
                <button onClick={e => handleDelete(c.id, e)} className="p-1.5 hover:bg-red-50 hover:text-red-600 rounded-lg text-slate-400 transition-colors">
                  <Trash2 size={14} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      {showUpload && <UploadModal onClose={() => setShowUpload(false)} onSuccess={handleUploadSuccess} />}
    </div>
  )
}
