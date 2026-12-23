import { Bot, Send, Sparkles, Wrench, X } from 'lucide-react'
import { useState, type FormEvent } from 'react'
import { computeRiskMetrics, useTwinStore } from '../store/useTwinStore'
import type { Machine } from '../types/twin'

const prompts = [
  'Why is this machine degrading?',
  'What happens if I reduce RPM by 15%?',
  'Estimated downtime cost if ignored?',
  'Give me a step-by-step fix',
]

interface RootCauseAssistantProps {
  machine: Machine
  onClose: () => void
}

export default function RootCauseAssistant({ machine, onClose }: RootCauseAssistantProps) {
  const whatIf = useTwinStore((state) => state.whatIf)
  const applyRecommendedFix = useTwinStore((state) => state.applyRecommendedFix)
  const [question, setQuestion] = useState('')
  const [answer, setAnswer] = useState('')
  const metrics = computeRiskMetrics(machine.currentTelemetry, whatIf)

  function respondTo(prompt: string) {
    const lower = prompt.toLowerCase()
    if (lower.includes('cost') || lower.includes('downtime')) {
      const hours = Math.max(2, Math.round((100 - metrics.healthScore) / 5))
      const dollars = hours * 1_850
      setAnswer(`If the current ${metrics.failureMode} risk is ignored, the simulated estimate is about ${hours} hours of downtime, or approximately $${dollars.toLocaleString()} in lost production for ${machine.name}. Treat this as a planning estimate, not a financial forecast. The current model shows ${metrics.failureRisk}% failure risk.`)
    } else if (lower.includes('step') || lower.includes('fix')) {
      setAnswer(`1. ${metrics.rootCauseSummary} 2. Inspect ${machine.name}'s affected drive and bearing under lockout. 3. Apply the safe process preset and verify temperatures and vibration remain in range before returning to production.`)
    } else if (lower.includes('15%') || lower.includes('reduce rpm')) {
      const reducedRpm = Math.round(machine.currentTelemetry.rpm * 0.85)
      const projected = computeRiskMetrics(machine.currentTelemetry, { ...whatIf, rpm: reducedRpm })
      setAnswer(`At a 15% lower speed (${reducedRpm.toLocaleString()} RPM), the model estimates ${projected.healthScore}% health and ${projected.failureRisk}% risk versus ${metrics.healthScore}% health and ${metrics.failureRisk}% risk now. This is a what-if estimate; use the simulator sliders to apply it to the twin.`)
    } else {
      setAnswer(`${machine.name} currently reports ${machine.currentTelemetry.torqueNm.toFixed(1)} Nm torque, ${machine.currentTelemetry.processTempK.toFixed(1)} K process temperature, and ${machine.currentTelemetry.toolWearMin.toFixed(0)} minutes of tool wear. ${metrics.rootCauseSummary}`)
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!question.trim()) return
    respondTo(question.trim())
    setQuestion('')
  }

  function handleFix() {
    applyRecommendedFix(machine.id)
    setAnswer('Recommended safe process settings are applied to the what-if simulator. Watch the health estimate and component heatmap update, then verify the physical equipment before changing real operating parameters.')
  }

  return (
    <div className="fixed inset-0 z-40">
      <button type="button" aria-label="Close assistant" onClick={onClose} className="absolute inset-0 bg-slate-950/55 backdrop-blur-[2px]" />
      <aside className="absolute inset-y-0 right-0 flex w-full max-w-md flex-col border-l border-slate-800 bg-slate-950 shadow-2xl shadow-black/40">
        <header className="flex items-center justify-between border-b border-slate-800 p-5"><div className="flex items-center gap-3"><span className="grid h-10 w-10 place-items-center rounded-xl bg-cyan-400/10 text-cyan-300"><Bot size={20} /></span><div><h2 className="text-sm font-semibold">Root-cause assistant</h2><p className="mt-0.5 text-[10px] text-slate-500">{machine.id} · local diagnostic engine</p></div></div><button type="button" onClick={onClose} aria-label="Close assistant drawer" className="rounded-lg p-2 text-slate-500 hover:bg-slate-800 hover:text-white"><X size={17} /></button></header>
        <div className="flex-1 space-y-5 overflow-y-auto p-5">
          <div className="rounded-xl border border-cyan-500/15 bg-cyan-950/15 p-4"><div className="flex items-center gap-2 text-xs font-medium text-cyan-200"><Sparkles size={14} /> Current diagnosis</div><p className="mt-2 text-xs leading-5 text-slate-300">{metrics.rootCauseSummary}</p><p className="mt-3 text-[10px] text-slate-500">Grounded in {machine.currentTelemetry.torqueNm.toFixed(1)} Nm · {machine.currentTelemetry.processTempK.toFixed(1)} K · {machine.currentTelemetry.toolWearMin.toFixed(0)} min tool wear</p></div>
          <div><p className="mb-2 text-[10px] font-semibold uppercase tracking-wider text-slate-500">Ask a quick question</p><div className="flex flex-wrap gap-2">{prompts.map((prompt) => <button type="button" key={prompt} onClick={() => respondTo(prompt)} className="rounded-full border border-slate-800 bg-slate-900 px-3 py-2 text-left text-[10px] text-slate-300 transition hover:border-cyan-500/30 hover:text-cyan-200">{prompt}</button>)}</div></div>
          {answer && <div className="rounded-xl border border-slate-800 bg-slate-900/70 p-4"><p className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">Diagnostic response</p><p className="mt-2 text-xs leading-5 text-slate-200">{answer}</p></div>}
        </div>
        <footer className="space-y-3 border-t border-slate-800 p-5">
          <button type="button" onClick={handleFix} className="flex w-full items-center justify-center gap-2 rounded-xl bg-cyan-400 px-4 py-3 text-xs font-semibold text-slate-950 transition hover:bg-cyan-300"><Wrench size={15} /> Apply recommended fix to simulator</button>
          <form onSubmit={handleSubmit} className="flex gap-2"><input value={question} onChange={(event) => setQuestion(event.target.value)} placeholder="Ask about this machine…" className="min-w-0 flex-1 rounded-xl border border-slate-700 bg-slate-900 px-3 py-2.5 text-xs text-slate-100 outline-none focus:border-cyan-500" /><button type="submit" aria-label="Send question" className="grid w-10 shrink-0 place-items-center rounded-xl border border-slate-700 text-cyan-300 hover:bg-slate-800"><Send size={15} /></button></form>
          <p className="text-center text-[9px] leading-4 text-slate-600">Recommendations are simulated decision support; verify machine safety and maintenance procedures onsite.</p>
        </footer>
      </aside>
    </div>
  )
}
