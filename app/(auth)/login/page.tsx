'use client'

import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import { useRouter } from 'next/navigation'
import { Radio } from 'lucide-react'

export default function LoginPage() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [error, setError] = useState<string | null>(null)
  const [loading, setLoading] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  async function handleLogin() {
    setLoading(true)
    setError(null)
    const { error } = await supabase.auth.signInWithPassword({ email, password })
    if (error) {
      setError(error.message)
      setLoading(false)
    } else {
      router.push('/')
      router.refresh()
    }
  }

  return (
    <div className="min-h-screen bg-[#F9F9F8] flex items-center justify-center">
      <div className="w-full max-w-[360px]">
        <div className="flex items-center gap-2 justify-center mb-10">
          <div className="w-[22px] h-[22px] bg-neutral-900 rounded-[5px] flex items-center justify-center">
            <Radio size={12} className="text-white" />
          </div>
          <span className="text-[14px] font-medium tracking-tight text-neutral-900">Founder Radar</span>
        </div>

        <div className="bg-white border border-neutral-100 rounded-xl p-6 flex flex-col gap-4">
          <div>
            <h1 className="text-[18px] font-medium text-neutral-900">Sign in</h1>
            <p className="text-[13px] text-neutral-500 mt-0.5">Welcome back</p>
          </div>

          <div className="flex flex-col gap-3">
            <div>
              <label className="block text-[12px] text-neutral-600 mb-1.5">Email</label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors"
                placeholder="you@company.com"
              />
            </div>
            <div>
              <label className="block text-[12px] text-neutral-600 mb-1.5">Password</label>
              <input
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleLogin()}
                className="w-full h-9 px-3 rounded-md border border-neutral-200 text-[13px] bg-white text-neutral-900 placeholder:text-neutral-400 focus:outline-none focus:border-neutral-400 transition-colors"
                placeholder="••••••••"
              />
            </div>
          </div>

          {error && <p className="text-[12px] text-red-600 bg-red-50 px-3 py-2 rounded-md">{error}</p>}

          <button
            onClick={handleLogin}
            disabled={loading}
            className="w-full h-9 bg-neutral-900 text-white text-[13px] font-medium rounded-md hover:opacity-90 transition-opacity disabled:opacity-50"
          >
            {loading ? 'Signing in…' : 'Sign in'}
          </button>
        </div>

        <p className="text-center text-[12px] text-neutral-500 mt-4">
          Don&apos;t have an account?{' '}
          <a href="/signup" className="text-neutral-800 underline underline-offset-2">Sign up</a>
        </p>
      </div>
    </div>
  )
}
