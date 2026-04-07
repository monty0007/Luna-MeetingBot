import { useNavigate } from 'react-router-dom';

const ticker = ['Vercel', 'OpenAI', 'Stripe', 'Linear', 'Anthropic', 'Figma'];

export default function Landing() {
  const navigate = useNavigate();
  return (
    <div className="bg-[#020617] text-on-surface selection:bg-primary/30 antialiased overflow-x-hidden">
      {/* Header */}
      <header className="fixed top-0 w-full z-[100] flex justify-between items-center px-10 h-24 bg-slate-950/20 backdrop-blur-md">
        <div className="flex items-center gap-12">
          <span className="text-2xl font-black tracking-tighter text-white">Luna</span>
          <nav className="hidden lg:flex gap-10 items-center">
            <a className="text-white font-semibold text-sm tracking-widest uppercase hover:text-primary transition-all" href="#">Product</a>
            <a className="text-slate-400 font-semibold text-sm tracking-widest uppercase hover:text-white transition-all" href="#">Intelligence</a>
            <a className="text-slate-400 font-semibold text-sm tracking-widest uppercase hover:text-white transition-all" href="#">Ecosystem</a>
          </nav>
        </div>
        <div className="flex items-center gap-8">
          <button onClick={() => navigate('/dashboard')} className="text-slate-400 hover:text-white transition-colors text-xs font-bold tracking-widest uppercase">Sign In</button>
          <button onClick={() => navigate('/dashboard')} className="px-6 py-2 bg-white text-black font-bold text-xs tracking-widest uppercase rounded-full hover:bg-primary transition-all">Get Access</button>
        </div>
      </header>

      <main className="relative">
        {/* Hero */}
        <section className="relative min-h-screen flex flex-col items-center justify-center pt-32 pb-40 px-6 bg-mesh overflow-hidden">
          <div className="absolute top-1/4 left-1/2 -translate-x-1/2 w-[800px] h-[800px] hero-glow rounded-full -z-10 animate-pulse"></div>
          <div className="max-w-6xl mx-auto text-center relative z-10">
            <div className="inline-flex items-center gap-3 px-4 py-1.5 rounded-full glass-panel mb-12 border border-white/10">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span>
              </span>
              <span className="text-[10px] font-black uppercase tracking-[0.3em] text-white/80">Celestial AI v2.4 Release</span>
            </div>
            <h1 className="text-huge font-black text-white mb-10">
              LUNA<span className="text-primary/80">.</span>
            </h1>
            <div className="max-w-3xl mx-auto">
              <h2 className="text-3xl md:text-5xl font-light tracking-tight text-white/90 mb-10 leading-tight">
                Beyond listening. <br/>
                <span className="font-semibold text-transparent bg-clip-text bg-gradient-to-r from-primary to-violet-400 italic">Universal Meeting Synthesis.</span>
              </h2>
              <div className="flex flex-col sm:flex-row gap-6 justify-center items-center mt-12">
                <button onClick={() => navigate('/dashboard')} className="premium-btn px-10 py-5 bg-primary text-on-primary font-black rounded-full shadow-[0_0_40px_rgba(189,157,255,0.4)] hover:shadow-[0_0_60px_rgba(189,157,255,0.6)] text-sm uppercase tracking-widest">
                  Join The Orbit
                </button>
                <button onClick={() => navigate('/dashboard')} className="px-10 py-5 glass-panel text-white font-black rounded-full hover:bg-white/10 transition-all text-sm uppercase tracking-widest border border-white/20">
                  View Demo
                </button>
              </div>
            </div>
          </div>

          {/* Dashboard preview */}
          <div className="mt-32 w-full max-w-7xl mx-auto relative px-6">
            <div className="relative rounded-3xl border border-white/10 glass-panel p-2 shadow-2xl hover:scale-[1.01] transition-transform duration-700">
              <div className="absolute -inset-2 bg-gradient-to-br from-primary/20 via-transparent to-violet-500/20 blur-2xl -z-10"></div>
              <div className="bg-black/40 rounded-2xl overflow-hidden border border-white/5">
                <div className="flex items-center justify-between px-6 py-4 bg-white/5">
                  <div className="flex gap-2">
                    <div className="w-3 h-3 rounded-full bg-red-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-amber-500/50"></div>
                    <div className="w-3 h-3 rounded-full bg-emerald-500/50"></div>
                  </div>
                  <div className="text-[9px] text-white/40 tracking-[0.4em] font-mono uppercase">System Active // Luna_WS_4.0</div>
                  <div className="w-10"></div>
                </div>
                <div className="bg-surface-container p-8 min-h-[300px] flex items-center justify-center">
                  <div className="text-center">
                    <div className="w-16 h-16 rounded-2xl bg-primary/20 flex items-center justify-center mx-auto mb-4 animate-pulse">
                      <span className="material-symbols-outlined text-primary text-3xl" style={{fontVariationSettings:"'FILL' 1"}}>auto_awesome</span>
                    </div>
                    <p className="text-white/60 font-bold uppercase tracking-widest text-sm">Luna AI Dashboard</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Ticker */}
        <div className="py-12 bg-slate-950/40 border-y border-white/5 overflow-hidden">
          <div className="flex whitespace-nowrap animate-ticker">
            {[0, 1].map(i => (
              <div key={i} className="flex gap-20 items-center px-10">
                <span className="text-white/20 text-xl font-black italic tracking-widest uppercase px-4">Global Intelligence</span>
                {ticker.map(t => <span key={t} className="text-white/40 text-sm font-bold tracking-[0.5em] uppercase">{t}</span>)}
              </div>
            ))}
          </div>
        </div>

        {/* Features */}
        <section className="py-60 px-6 max-w-[1400px] mx-auto">
          <div className="flex flex-col lg:flex-row gap-24 items-start mb-40">
            <div className="lg:sticky lg:top-40 lg:w-1/3">
              <h3 className="text-xs uppercase tracking-[0.6em] text-primary font-black mb-8">Capabilities</h3>
              <h4 className="text-6xl font-black tracking-tighter text-white leading-[0.9] mb-10">Total Recall for Every Word.</h4>
              <p className="text-xl text-slate-400 leading-relaxed max-w-md">Luna isn't just a bot. It's a high-fidelity memory architecture for your organization.</p>
            </div>
            <div className="flex-1 space-y-32">
              {[
                { num: '01', icon: 'groups', color: 'primary', title: 'Omni-Platform Presence', desc: 'Seamlessly joins Zoom, Teams, Meet, and Webex without friction. Invite Luna via calendar or direct bot injection.', tags: ['Google Meet', 'Microsoft Teams', 'Zoom Audio'] },
                { num: '02', icon: 'transcribe', color: 'tertiary', title: 'Semantic Transcription', desc: 'Real-time speaker diarization with 99.8% accuracy. We don\'t just transcribe; we understand context, sarcasm, and technical jargon.', tags: [] },
                { num: '03', icon: 'auto_fix_high', color: 'primary', title: 'Autonomous Briefs', desc: 'Luna generates executive summaries that highlight decision paths and pivot points, reducing review time by 85%.', tags: [] },
              ].map(({ num, icon, color, title, desc, tags }) => (
                <div key={num} className={`group relative ${num === '02' ? 'lg:ml-20' : ''}`}>
                  <div className="absolute -left-12 top-0 text-[10rem] font-black text-white/5 select-none leading-none">{num}</div>
                  <div className={`glass-panel p-12 rounded-3xl border border-white/10 hover:border-${color}/40 transition-all duration-700`}>
                    <div className={`w-16 h-16 rounded-2xl bg-${color}/10 flex items-center justify-center mb-8 border border-${color}/20`}>
                      <span className={`material-symbols-outlined text-3xl text-${color}`}>{icon}</span>
                    </div>
                    <h5 className="text-3xl font-black text-white mb-6">{title}</h5>
                    <p className="text-slate-400 text-lg leading-relaxed mb-10">{desc}</p>
                    {tags.length > 0 && (
                      <div className="flex flex-wrap gap-3">
                        {tags.map(t => <span key={t} className="px-4 py-2 rounded-full bg-white/5 text-[10px] font-bold tracking-widest uppercase border border-white/5 text-slate-300">{t}</span>)}
                      </div>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA */}
        <section className="py-40 px-6 relative overflow-hidden">
          <div className="absolute inset-0 bg-gradient-to-b from-transparent via-primary/5 to-transparent"></div>
          <div className="max-w-6xl mx-auto glass-panel border border-white/10 rounded-[3rem] p-24 text-center relative overflow-hidden group">
            <div className="absolute -top-40 -left-40 w-96 h-96 bg-primary/20 blur-[150px] rounded-full group-hover:scale-150 transition-transform duration-1000"></div>
            <div className="absolute -bottom-40 -right-40 w-96 h-96 bg-violet-600/20 blur-[150px] rounded-full group-hover:scale-150 transition-transform duration-1000"></div>
            <h4 className="text-5xl md:text-7xl font-black text-white mb-8 tracking-tighter">Ready for liftoff?</h4>
            <p className="text-xl text-slate-400 mb-16 max-w-2xl mx-auto leading-relaxed">Join the world's most innovative teams who have already reclaimed 10+ hours a week with Luna.</p>
            <div className="flex flex-col sm:flex-row gap-8 justify-center">
              <button onClick={() => navigate('/dashboard')} className="premium-btn px-12 py-6 bg-white text-black font-black rounded-full hover:bg-primary hover:text-white transition-all text-sm uppercase tracking-widest shadow-2xl">Claim Your Access</button>
              <button className="px-12 py-6 border border-white/20 text-white font-black rounded-full hover:bg-white/5 transition-all text-sm uppercase tracking-widest">Consult an Expert</button>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-slate-950 pt-32 pb-12 px-10 border-t border-white/5">
        <div className="max-w-7xl mx-auto">
          <div className="grid grid-cols-1 md:grid-cols-6 gap-20 mb-32">
            <div className="col-span-2">
              <span className="text-4xl font-black tracking-tighter text-white mb-10 block">Luna</span>
              <p className="text-slate-400 max-w-xs mb-10 text-sm leading-loose">The next evolution of enterprise consciousness. Scalable meeting intelligence for high-velocity teams.</p>
            </div>
            <div>
              <h6 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-10">Intelligence</h6>
              <ul className="space-y-4 text-sm text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">Synthesis Engine</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Ecosystem Core</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Memory Vault</a></li>
              </ul>
            </div>
            <div>
              <h6 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-10">Company</h6>
              <ul className="space-y-4 text-sm text-slate-400">
                <li><a className="hover:text-primary transition-colors" href="#">Manifesto</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Journal</a></li>
                <li><a className="hover:text-primary transition-colors" href="#">Careers</a></li>
              </ul>
            </div>
            <div className="col-span-2">
              <h6 className="text-white font-black text-xs uppercase tracking-[0.3em] mb-10">Stay Informed</h6>
              <div className="flex">
                <input className="bg-white/5 border border-white/10 px-6 py-4 rounded-l-full w-full focus:outline-none focus:border-primary text-sm text-on-surface" placeholder="orbital@agency.com" type="email"/>
                <button className="bg-primary text-black font-black px-8 py-4 rounded-r-full hover:bg-white transition-all text-xs uppercase tracking-widest">Orbit</button>
              </div>
            </div>
          </div>
          <div className="pt-12 border-t border-white/5 flex flex-col md:flex-row justify-between items-center gap-8">
            <p className="text-[10px] text-slate-600 font-bold uppercase tracking-[0.4em]">© 2026 LUNA INTELLIGENCE. ALL SYSTEMS OPERATIONAL.</p>
            <div className="flex gap-10 text-[10px] text-slate-600 font-bold uppercase tracking-[0.4em]">
              <a className="hover:text-white transition-colors" href="#">Legal</a>
              <a className="hover:text-white transition-colors" href="#">Privacy</a>
              <a className="hover:text-white transition-colors" href="#">Security</a>
            </div>
          </div>
        </div>
      </footer>
    </div>
  );
}
