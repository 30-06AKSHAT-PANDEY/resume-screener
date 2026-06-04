import axios from 'axios'

const api = axios.create({
  baseURL: '/api',
  headers: { 'Content-Type': 'application/json' }
})

// Attach JWT token
api.interceptors.request.use(config => {
  const token = localStorage.getItem('token')
  if (token) config.headers.Authorization = `Bearer ${token}`
  return config
})

// Redirect to login on 401
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

export default api

// ─── Auth ─────────────────────────────────────────────────────────────────────
export const authApi = {
  login: (email, password) => api.post('/auth/login', { email, password }),
  register: (name, email, password) => api.post('/auth/register', { name, email, password }),
}

// ─── Candidates ───────────────────────────────────────────────────────────────
export const candidateApi = {
  upload: (formData) => api.post('/candidates/upload', formData, {
    headers: { 'Content-Type': 'multipart/form-data' }
  }),
  getAll: () => api.get('/candidates'),
  getById: (id) => api.get(`/candidates/${id}`),
  delete: (id) => api.delete(`/candidates/${id}`),
}

// ─── Jobs ─────────────────────────────────────────────────────────────────────
export const jobApi = {
  create: (data) => api.post('/jobs', data),
  getAll: () => api.get('/jobs'),
  getActive: () => api.get('/jobs/active'),
  getById: (id) => api.get(`/jobs/${id}`),
  update: (id, data) => api.put(`/jobs/${id}`, data),
  delete: (id) => api.delete(`/jobs/${id}`),
}

// ─── Screening ────────────────────────────────────────────────────────────────
export const screeningApi = {
  screenJob: (jobId) => api.post(`/screening/jobs/${jobId}/screen`),
  getRankings: (jobId) => api.get(`/screening/jobs/${jobId}/rankings`),
  generateQuestions: (jobId, candidateId) =>
    api.post(`/screening/jobs/${jobId}/candidates/${candidateId}/questions`),
  getQuestions: (jobId, candidateId) =>
    api.get(`/screening/jobs/${jobId}/candidates/${candidateId}/questions`),
}
