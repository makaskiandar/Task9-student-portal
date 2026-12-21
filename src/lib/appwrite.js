import { Client, Account, Databases, Storage } from 'appwrite'
import { PHOTOS_BUCKET } from './config'

export const photoUrl = (fileId, size = 96) =>
  fileId
    ? `${import.meta.env.VITE_APPWRITE_ENDPOINT}/storage/buckets/${PHOTOS_BUCKET}/files/${fileId}/preview?project=${import.meta.env.VITE_APPWRITE_PROJECT_ID}&width=${size}&height=${size}`
    : null
const client = new Client()
  .setEndpoint(import.meta.env.VITE_APPWRITE_ENDPOINT)
  .setProject(import.meta.env.VITE_APPWRITE_PROJECT_ID)

export const account = new Account(client)
export const databases = new Databases(client)
export const storage = new Storage(client)