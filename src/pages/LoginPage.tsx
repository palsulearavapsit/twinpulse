import { Activity, ArrowRight, ShieldCheck } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { Navigate, useNavigate } from 'react-router-dom'
import { isSupabaseConfigured, supabase } from '../lib/supabase'
import { useAuthStore } from '../store/useAuthStore'
import type { UserRole } from '../types/twin'

const roles: UserRole[] = ['Operator', 'Maintenance Engineer', 'Plant Manager']

export default function LoginPage() {
  const user = useAuthStore((state) => state.user)
  const loginDemo = useAuthStore((state) => state.loginDemo)
  const setUser = useAuthStore((state) => state.setUser)
  const navigate = useNavigate()
  const [email, setEmail] = useState('operator@twinpulse.io')
  const [password, setPassword] = useState('')
  const [role, setRole] = useState<UserRole>('Operator')
  const [error, setError] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)

  if (user) return <Navigate to="/overview" replace />

  function enterDemo() {
    loginDemo(email.trim() || 'operator@twinpulse.io', role)
    navigate('/overview')
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    setError('')
    if (!isSupabaseConfigured || !supabase) {
      setError('Supabase is not configured in this environment. Use Enter Demo Mode to explore the app.')
      return
    }
    setIsSubmitting(true)
    try {
      const { data, error: authError } = await supabase.auth.signInWithPassword({ email, password })
      if (authError) {
        setError(authError.message)
        return
      }
      if (!data.user) {
        setError('Authentication completed without a user profile. Please try again.')
        return
      }
      setUser({ email: data.user.email ?? email, role, isDemo: false })
      navigate('/overview')
    } catch (authFailure) {
      setError(authFailure instanceof Error ? authFailure.message : 'Sign-in failed due to a network error.')
    } finally {
      setIsSubmitting(false)
    }
  }

  return (
    <main className="relative flex min-h-screen items-center justify-center overflow-hidden bg-slate-950 px-4 py-10 text-slate-100">
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(rgba(30,41,59,0.22)_1px,transparent_1px),linear-gradient(90deg,rgba(30,41,59,0.22)_1px,transparent_1px)] bg-[size:44px_44px]" />
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_50%_0%,rgba(8,145,178,0.18),transparent_58%)]" />
      <section className="relative w-full max-w-md rounded-3xl border border-slate-800 bg-slate-900/85 p-8 shadow-2xl shadow-cyan-950/20 backdrop-blur-xl">
        <div className="mb-8 flex items-center gap-3">
          <div className="grid h-11 w-11 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Activity size={23} /></div>
          <div><p className="text-lg font-bold tracking-tight">TwinPulse <span className="text-cyan-300">XR</span></p><p className="text-xs text-slate-500">Industrial intelligence platform</p></div>
        </div>
        <h1 className="text-2xl font-semibold">Welcome to the plant</h1>
        <p className="mt-2 text-sm leading-6 text-slate-400">Monitor asset health, explore the live digital twin, and prevent unplanned downtime.</p>
        <form className="mt-7 space-y-4" onSubmit={handleSubmit}>
          <label className="block text-xs font-medium text-slate-300" htmlFor="role">Workspace role</label>
          <select id="role" value={role} onChange={(event) => setRole(event.target.value as UserRole)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm text-slate-100 outline-none focus:border-cyan-400">
            {roles.map((item) => <option key={item}>{item}</option>)}
          </select>
          <label className="block text-xs font-medium text-slate-300" htmlFor="email">Work email</label>
          <input id="email" type="email" required value={email} onChange={(event) => setEmail(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10" />
          <label className="block text-xs font-medium text-slate-300" htmlFor="password">Password</label>
          <input id="password" type="password" required value={password} onChange={(event) => setPassword(event.target.value)} className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-sm outline-none transition focus:border-cyan-400 focus:ring-2 focus:ring-cyan-400/10" />
          {error && <p role="alert" className="rounded-lg border border-rose-500/20 bg-rose-500/10 px-3 py-2 text-xs leading-5 text-rose-200">{error}</p>}
          <button type="submit" disabled={isSubmitting} className="flex w-full items-center justify-center gap-2 rounded-xl border border-slate-700 px-4 py-3 text-sm font-medium text-slate-200 transition hover:border-cyan-500/40 hover:text-white disabled:opacity-50">{isSubmitting ? 'Signing in…' : 'Sign in'} <ArrowRight size={16} /></button>
        </form>
        <div className="my-5 flex items-center gap-3 text-[10px] uppercase tracking-widest text-slate-600"><span className="h-px flex-1 bg-slate-800" />or try the demo<span className="h-px flex-1 bg-slate-800" /></div>
        <button type="button" onClick={enterDemo} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-sm font-semibold text-slate-950 transition hover:bg-cyan-300">Enter Demo Mode <ArrowRight size={16} /></button>
        <div className="mt-5 flex items-start gap-3 rounded-xl border border-slate-800 bg-slate-950/70 p-3 text-xs leading-5 text-slate-400">
          <ShieldCheck className="mt-0.5 shrink-0 text-emerald-400" size={16} />
          <p>{isSupabaseConfigured ? 'Supabase sign-in is configured. Demo mode remains available for offline judging.' : 'Supabase is not configured. Sign-in remains offline-safe; demo mode uses local simulated data only.'}</p>
        </div>
      </section>
    </main>
  )
}
