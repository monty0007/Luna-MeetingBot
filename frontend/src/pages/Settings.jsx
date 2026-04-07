import { useState } from 'react';
import AppLayout from '../components/AppLayout';

export default function Settings() {
  const [botName, setBotName] = useState('Luna');
  const [diarization, setDiarization] = useState(true);
  const [emailUpdates, setEmailUpdates] = useState(true);
  const [emailSummary, setEmailSummary] = useState(true);
  const [slackSummary, setSlackSummary] = useState(true);
  const [saved, setSaved] = useState(false);

  const save = () => {
    setSaved(true);
    setTimeout(() => setSaved(false), 3000);
  };

  const Toggle = ({ checked, onChange }) => (
    <label className="relative inline-flex items-center cursor-pointer">
      <input checked={checked} onChange={e => onChange(e.target.checked)} className="sr-only peer" type="checkbox"/>
      <div className="w-11 h-6 bg-slate-700 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:start-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-primary"></div>
    </label>
  );

  return (
    <AppLayout>
      <div className="pt-10 pb-12 px-10 max-w-6xl mx-auto">
        <div className="mb-12">
          <h2 className="text-4xl font-black tracking-tight text-slate-100 mb-2">Workspace Configuration</h2>
          <p className="text-on-surface-variant max-w-2xl">Refine your celestial workspace environment. Customize Luna's identity, manage neural model preferences, and configure integrations.</p>
        </div>

        <div className="grid grid-cols-12 gap-6">
          {/* Bot Identity */}
          <section className="col-span-12 md:col-span-8 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex items-start justify-between mb-8">
              <div>
                <h3 className="text-lg font-bold text-primary tracking-tight mb-1">Bot Identity</h3>
                <p className="text-xs text-on-surface-variant font-bold uppercase tracking-widest">Visual Presence</p>
              </div>
              <div className="p-2 bg-primary/10 rounded-lg">
                <span className="material-symbols-outlined text-primary" style={{fontVariationSettings:"'FILL' 1"}}>face</span>
              </div>
            </div>
            <div className="flex flex-col md:flex-row gap-8 items-center">
              <div className="relative group cursor-pointer flex-shrink-0">
                <div className="w-32 h-32 rounded-2xl bg-surface-container-highest flex items-center justify-center border-2 border-dashed border-outline-variant group-hover:border-primary transition-all">
                  <span className="material-symbols-outlined text-5xl text-primary/40" style={{fontVariationSettings:"'FILL' 1"}}>auto_awesome</span>
                </div>
                <div className="absolute -bottom-2 -right-2 bg-primary text-on-primary w-8 h-8 rounded-full flex items-center justify-center shadow-lg">
                  <span className="material-symbols-outlined text-sm">edit</span>
                </div>
              </div>
              <div className="flex-1 space-y-6 w-full">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Luna's Display Name</label>
                  <input
                    value={botName}
                    onChange={e => setBotName(e.target.value)}
                    className="w-full bg-surface-container-highest border-none rounded-lg px-4 py-3 text-on-surface focus:ring-2 focus:ring-primary/50 transition-all font-medium"
                  />
                </div>
                <p className="text-sm text-on-surface-variant">This name will be visible to all participants during transcription sessions and in meeting summaries.</p>
              </div>
            </div>
          </section>

          {/* AI Model */}
          <section className="col-span-12 md:col-span-4 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10 flex flex-col justify-between">
            <div>
              <div className="flex items-center gap-3 mb-6">
                <div className="p-2 bg-tertiary/10 rounded-lg">
                  <span className="material-symbols-outlined text-tertiary">psychology</span>
                </div>
                <h3 className="text-lg font-bold text-slate-100 tracking-tight">AI Intelligence</h3>
              </div>
              <div className="space-y-6">
                <div>
                  <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Summarization Model</label>
                  <select className="w-full bg-surface-container-highest border-none rounded-lg px-4 py-3 text-on-surface focus:ring-2 focus:ring-primary/50 transition-all font-medium appearance-none">
                    <option>Claude 3.5 Sonnet</option>
                    <option selected>GPT-4o</option>
                    <option>GPT-4.5 mini</option>
                  </select>
                </div>
                <p className="text-xs text-on-surface-variant leading-relaxed">Higher intelligence models provide better nuance but may increase processing time.</p>
              </div>
            </div>
          </section>

          {/* Transcription */}
          <section className="col-span-12 md:col-span-5 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-secondary-container/30 rounded-lg">
                <span className="material-symbols-outlined text-secondary">record_voice_over</span>
              </div>
              <h3 className="text-lg font-bold text-slate-100 tracking-tight">Transcription</h3>
            </div>
            <div className="space-y-8">
              <div>
                <label className="block text-xs font-bold text-slate-400 uppercase tracking-widest mb-2">Speech Model</label>
                <div className="w-full bg-surface-container-highest rounded-lg px-4 py-3 text-on-surface font-medium flex items-center justify-between">
                  <span>MAI-Transcribe-1</span>
                  <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">Active</span>
                </div>
                <p className="text-xs text-on-surface-variant mt-2">Azure AI Speech · Real-time streaming</p>
              </div>
              <div className="flex items-center justify-between p-4 bg-surface-container-highest/30 rounded-xl">
                <div>
                  <p className="font-bold text-sm text-slate-200">Speaker Diarization</p>
                  <p className="text-xs text-on-surface-variant">Identify and label multiple speakers.</p>
                </div>
                <Toggle checked={diarization} onChange={setDiarization} />
              </div>
            </div>
          </section>

          {/* Integrations */}
          <section className="col-span-12 md:col-span-7 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-primary/10 rounded-lg">
                <span className="material-symbols-outlined text-primary">hub</span>
              </div>
              <h3 className="text-lg font-bold text-slate-100 tracking-tight">Connected Ecosystems</h3>
            </div>
            <div className="space-y-6">
              <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between p-4 bg-surface-container-highest/30 rounded-xl gap-4">
                <div className="flex items-center gap-4">
                  <div className="w-10 h-10 bg-white rounded-lg flex items-center justify-center">
                    <svg className="w-6 h-6" viewBox="0 0 24 24"><path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4"/><path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853"/><path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l3.66-2.84z" fill="#FBBC05"/><path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z" fill="#EA4335"/></svg>
                  </div>
                  <div>
                    <p className="font-bold text-sm text-slate-100">Google Workspace</p>
                    <p className="text-xs text-on-surface-variant">Session-based authentication</p>
                  </div>
                </div>
                <button className="px-4 py-2 text-xs font-bold text-error border border-error/20 rounded-lg hover:bg-error/10 transition-all uppercase tracking-widest">Disconnect</button>
              </div>

              <div className="p-4 bg-surface-container-highest/30 rounded-xl space-y-3">
                <div className="flex items-center gap-4 mb-2">
                  <div className="w-10 h-10 bg-[#4A154B] rounded-lg flex items-center justify-center">
                    <span className="material-symbols-outlined text-white text-sm">campaign</span>
                  </div>
                  <p className="font-bold text-sm text-slate-100">Slack Webhook URL</p>
                </div>
                <input className="w-full bg-surface-container-low border-none rounded-lg px-4 py-2 text-xs text-slate-400 font-mono focus:ring-1 focus:ring-primary/50" type="password" placeholder="https://hooks.slack.com/services/..."/>
              </div>
            </div>
          </section>

          {/* Notifications */}
          <section className="col-span-12 bg-surface-container-low rounded-xl p-8 border border-outline-variant/10">
            <div className="flex items-center gap-3 mb-8">
              <div className="p-2 bg-primary/10 rounded-lg">
                <span className="material-symbols-outlined text-primary">notifications_active</span>
              </div>
              <h3 className="text-lg font-bold text-slate-100 tracking-tight">Notification Channels</h3>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-4">
                {[
                  { label: 'Email Updates', sub: 'General system alerts and logs.', icon: 'mail', checked: emailUpdates, onChange: setEmailUpdates },
                  { label: 'Email Summary Ready', sub: 'Receive AI notes immediately after a meeting.', icon: 'task_alt', checked: emailSummary, onChange: setEmailSummary },
                ].map(({ label, sub, icon, checked, onChange }) => (
                  <div key={label} className="flex items-center justify-between p-4 bg-surface-container-highest/30 rounded-xl">
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-slate-400">{icon}</span>
                      <div>
                        <p className="font-bold text-sm text-slate-200">{label}</p>
                        <p className="text-xs text-on-surface-variant">{sub}</p>
                      </div>
                    </div>
                    <Toggle checked={checked} onChange={onChange} />
                  </div>
                ))}
              </div>
              <div className="space-y-4">
                <div className="flex items-center justify-between p-4 bg-surface-container-highest/30 rounded-xl border border-primary/10">
                  <div className="flex items-center gap-3">
                    <span className="material-symbols-outlined text-primary">campaign</span>
                    <div>
                      <p className="font-bold text-sm text-slate-200">Slack Summary Ready</p>
                      <p className="text-xs text-on-surface-variant">Automated summary broadcast to linked channel.</p>
                    </div>
                  </div>
                  <Toggle checked={slackSummary} onChange={setSlackSummary} />
                </div>
              </div>
            </div>
          </section>
        </div>

        {/* Footer */}
        <div className="mt-12 flex justify-end gap-4 border-t border-slate-800 pt-8">
          <button className="px-6 py-2.5 text-sm font-bold text-slate-400 hover:text-slate-100 transition-all uppercase tracking-widest">Revert Changes</button>
          <button onClick={save} className="px-8 py-2.5 bg-gradient-to-r from-primary to-primary-dim text-on-primary rounded-lg font-bold shadow-lg shadow-primary/20 hover:scale-105 transition-all uppercase tracking-widest">
            {saved ? '✅ Saved' : 'Apply Configuration'}
          </button>
        </div>
      </div>
    </AppLayout>
  );
}
