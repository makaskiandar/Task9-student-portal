import { createContext, useContext, useEffect, useState, useCallback } from 'react'
import { ID, Permission, Role } from 'appwrite'
import { account, databases, storage } from '../lib/appwrite'
import { DB_ID, STUDENTS_COL, PHOTOS_BUCKET } from '../lib/config'

const AuthContext = createContext(null)
export const useAuth = () => useContext(AuthContext)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [profile, setProfile] = useState(null)
  const [loading, setLoading] = useState(true)
  const [authOpen, setAuthOpen] = useState(false) // controls SignInModal

  const loadProfile = useCallback(async (u) => {
    try {
      setProfile(await databases.getDocument(DB_ID, STUDENTS_COL, u.$id))
    } catch {
      setProfile(null)
    }
  }, [])

  useEffect(() => {
    ;(async () => {
      try {
        const u = await account.get()
        setUser(u)
        await loadProfile(u)
      } catch {
        setUser(null)
      } finally {
        setLoading(false)
      }
    })()
  }, [loadProfile])

  // details = { fullName, rollNo, department, section, semester }
  const register = async ({ email, password, ...details }, photoFile) => {
    await account.create(ID.unique(), email, password, details.fullName)
    await account.createEmailPasswordSession(email, password)
    const u = await account.get()

    let photoId = null
    if (photoFile) {
      const f = await storage.createFile(PHOTOS_BUCKET, ID.unique(), photoFile)
      photoId = f.$id
    }

    const doc = await databases.createDocument(
      DB_ID, STUDENTS_COL, u.$id,
      { ...details, email, photoId },
      [Permission.read(Role.user(u.$id)), Permission.update(Role.user(u.$id))]
    )
    setUser(u)
    setProfile(doc)
  }

  const login = async (email, password) => {
    await account.createEmailPasswordSession(email, password)
    const u = await account.get()
    setUser(u)
    await loadProfile(u)
  }

  const logout = async () => {
    await account.deleteSession('current')
    setUser(null)
    setProfile(null)
  }

  return (
    <AuthContext.Provider
      value={{ user, profile, loading, register, login, logout, authOpen, setAuthOpen }}
    >
      {children}
    </AuthContext.Provider>
  )
}