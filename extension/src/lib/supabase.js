import { createClient } from '@supabase/supabase-js'

const SUPABASE_URL = import.meta.env.VITE_SUPABASE_URL || ''
const SUPABASE_ANON_KEY = import.meta.env.VITE_SUPABASE_ANON_KEY || ''

// Chrome storage adapter so sessions persist in extension storage (not localStorage)
const chromeStorageAdapter = {
  getItem: (key) =>
    new Promise((resolve) => chrome.storage.local.get(key, (r) => resolve(r[key] ?? null))),
  setItem: (key, value) =>
    new Promise((resolve) => chrome.storage.local.set({ [key]: value }, resolve)),
  removeItem: (key) =>
    new Promise((resolve) => chrome.storage.local.remove(key, resolve)),
}

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: chromeStorageAdapter,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
  },
})

export const STATUS_OPTIONS = ['wishlist', 'applied', 'interview', 'offer', 'rejected']

export const STATUS_META = {
  wishlist:  { label: 'Wishlist',  color: 'bg-blue-100 text-blue-800',   dot: 'bg-blue-500' },
  applied:   { label: 'Applied',   color: 'bg-amber-100 text-amber-800', dot: 'bg-amber-500' },
  interview: { label: 'Interview', color: 'bg-purple-100 text-purple-800', dot: 'bg-purple-500' },
  offer:     { label: 'Offer',     color: 'bg-green-100 text-green-800', dot: 'bg-green-500' },
  rejected:  { label: 'Rejected',  color: 'bg-red-100 text-red-800',    dot: 'bg-red-400' },
}
