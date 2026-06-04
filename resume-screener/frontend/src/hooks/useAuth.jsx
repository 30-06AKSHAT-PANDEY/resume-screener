import { createContext, useContext, useState, useEffect } from 'react'
import { authApi } from '../api'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    const token = localStorage.getItem('token')
    const email = localStorage.getItem('userEmail')
    const name = localStorage.getItem('userName')
    if (token) setUser({ token, email, name })
    setLoading(false)
  }, [])

  const login = async (email, password) => {
    const res = await authApi.login(email, password)
    const { token, name } = res.data
    localStorage.setItem('token', token)
    localStorage.setItem('userEmail', email)
    localStorage.setItem('userName', name || email)
    setUser({ token, email, name })
    return res.data
  }

  const register = async (name, email, password) => {
    const res = await authApi.register(name, email, password)
    const { token } = res.data
    localStorage.setItem('token', token)
    localStorage.setItem('userEmail', email)
    localStorage.setItem('userName', name)
    setUser({ token, email, name })
    return res.data
  }

  const logout = () => {
    localStorage.clear()
    setUser(null)
  }

  return (
    <AuthContext.Provider value={{ user, loading, login, register, logout }}>
      {children}
    </AuthContext.Provider>
  )
}

export const useAuth = () => useContext(AuthContext)
