import { NavLink, useNavigate } from 'react-router-dom';

const navItems = [
  { to: '/dashboard', icon: 'dashboard', label: 'Dashboard' },
  { to: '/meetings', icon: 'videocam', label: 'Meetings' },
  { to: '/transcripts', icon: 'description', label: 'Transcripts' },
  { to: '/settings', icon: 'settings', label: 'Settings' },
];

export default function Sidebar() {
  const navigate = useNavigate();
  return (
    <aside className="fixed left-0 top-0 h-full flex flex-col py-8 bg-slate-950 w-64 border-r border-slate-800/20 z-40">
      <div className="px-6 mb-8">
        <div className="flex items-center gap-3 mb-6">
          <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-primary to-primary-dim flex items-center justify-center shadow-lg shadow-primary/20">
            <span className="material-symbols-outlined text-on-primary" style={{fontVariationSettings:"'FILL' 1"}}>auto_awesome</span>
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-100 leading-none">Luna AI</h2>
            <p className="text-[10px] font-bold uppercase tracking-widest text-slate-500 mt-1">Celestial Workspace</p>
          </div>
        </div>
        <button
          onClick={() => navigate('/dashboard')}
          className="w-full bg-gradient-to-r from-primary to-primary-dim text-on-primary font-bold py-2.5 rounded-md flex items-center justify-center gap-2 transition-transform active:scale-95 shadow-lg shadow-primary/10"
        >
          <span className="material-symbols-outlined text-sm">add</span>
          New Meeting
        </button>
      </div>

      <nav className="flex-1 space-y-1 px-3 overflow-y-auto no-scrollbar">
        {navItems.map(({ to, icon, label }) => (
          <NavLink
            key={to}
            to={to}
            className={({ isActive }) =>
              `flex items-center gap-3 px-4 py-3 rounded-md transition-colors text-xs font-bold uppercase tracking-widest ${
                isActive
                  ? 'bg-violet-500/10 text-violet-400 border-r-4 border-violet-500'
                  : 'text-slate-500 hover:text-slate-300 hover:bg-slate-900/50'
              }`
            }
          >
            <span className="material-symbols-outlined">{icon}</span>
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="px-3 pt-4 border-t border-slate-800/20 space-y-1">
        <a className="flex items-center gap-3 px-4 py-3 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-900/50 transition-colors text-xs font-bold uppercase tracking-widest" href="#">
          <span className="material-symbols-outlined">contact_support</span>
          Support
        </a>
        <a className="flex items-center gap-3 px-4 py-3 rounded-md text-slate-500 hover:text-slate-300 hover:bg-slate-900/50 transition-colors text-xs font-bold uppercase tracking-widest" href="#">
          <span className="material-symbols-outlined">person</span>
          Account
        </a>
      </div>
    </aside>
  );
}
