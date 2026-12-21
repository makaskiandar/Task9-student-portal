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
    setUser(u)

    let doc = await databases.createDocument(
      DB_ID, STUDENTS_COL, u.$id,
      { ...details, email },
      [Permission.read(Role.user(u.$id)), Permission.update(Role.user(u.$id))]
    )
    setProfile(doc)

    if (photoFile) {
      const photoId = await uploadPhoto(u.$id, photoFile)
      doc = await databases.updateDocument(DB_ID, STUDENTS_COL, u.$id, { photoId })
      setProfile(doc)
    }
  }

   const updateProfile = async (details, photoFile) => {
    let photoId
    if (photoFile) {
      photoId = await uploadPhoto(user.$id, photoFile)
      if (profile?.photoId) storage.deleteFile(PHOTOS_BUCKET, profile.photoId).catch(() => {})
    }

    const data = { ...details, ...(photoId && { photoId }) }

    const doc = profile
      ? await databases.updateDocument(DB_ID, STUDENTS_COL, user.$id, data)
      : await databases.createDocument(
          DB_ID, STUDENTS_COL, user.$id,
          { ...data, email: user.email },
          [Permission.read(Role.user(user.$id)), Permission.update(Role.user(user.$id))]
        )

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
  
  const photoPerms = (uid) => [
  Permission.read(Role.any()),       // so <img> tags can load it (and the teacher portal can too)
  Permission.update(Role.user(uid)),
  Permission.delete(Role.user(uid)),
]

const uploadPhoto = async (uid, file) => {
  const f = await storage.createFile(PHOTOS_BUCKET, ID.unique(), file, photoPerms(uid))
  return f.$id
}
  return (
    <AuthContext.Provider
     value={{ user, profile, loading, register, login, logout, updateProfile, authOpen, setAuthOpen }}
    >
      {children}
    </AuthContext.Provider>
  )
}