import { Link } from 'react-router-dom';
import Sidebar from './Sidebar';

export default function AppLayout({ children }) {
  return (
    <div className="bg-background min-h-screen">
      <Sidebar />
      {/* Top header */}
      <header className="fixed top-0 right-0 left-64 h-16 z-40 bg-slate-950/80 backdrop-blur-xl border-b border-slate-800/30 flex justify-between items-center px-8 shadow-2xl shadow-indigo-500/5">
        <div className="relative hidden lg:block">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-slate-500 text-sm">search</span>
          <input
            className="bg-surface-container-highest/50 border-none rounded-full pl-10 pr-4 py-1.5 text-sm focus:ring-1 focus:ring-primary w-64 transition-all text-on-surface"
            placeholder="Search workspace..."
            type="text"
          />
        </div>
        <div className="flex items-center gap-4">
          <button className="p-2 text-slate-400 hover:text-slate-100 transition-colors">
            <span className="material-symbols-outlined">notifications</span>
          </button>
          <button className="p-2 text-slate-400 hover:text-slate-100 transition-colors">
            <span className="material-symbols-outlined">help</span>
          </button>
          <div className="w-8 h-8 rounded-full bg-surface-variant overflow-hidden ml-2 border border-outline-variant/30 flex items-center justify-center text-xs font-bold text-slate-300">
            L
          </div>
        </div>
      </header>
      {/* Content */}
      <main className="ml-64 pt-16 min-h-screen">
        {children}
      </main>
    </div>
  );
}
