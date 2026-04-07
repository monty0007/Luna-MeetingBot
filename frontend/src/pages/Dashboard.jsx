import { useState, useEffect, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import AppLayout from '../components/AppLayout';

function useMeetings() {
  const [meetings, setMeetings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = async () => {
    try {
      const res = await fetch('/api/meetings');
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      setMeetings(await res.json());
      setError(null);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { load(); }, []);
  return { meetings, loading, error, reload: load };
}

function computeStats(meetings) {
  const total = meetings.length;
  let totalMs = 0;
  let summaries = 0;
  for (const m of meetings) {
    if (m.start_time && m.end_time) {
      totalMs += new Date(m.end_time) - new Date(m.start_time);
    }
    if (m.hasSummary) summaries++;
  }
  const hours = (totalMs / 3_600_000).toFixed(1);
  return [
    { label: 'Total Meetings',      value: String(total),     icon: 'event_available' },
    { label: 'Hours Transcribed',   value: hours,             icon: 'schedule' },
    { label: 'Summaries Generated', value: String(summaries), icon: 'task_alt' },
  ];
}

function platformToLabel(p) {
  if (p === 'google') return 'Google Meet';
  if (p === 'zoom')   return 'Zoom';
  if (p === 'teams')  return 'Microsoft Teams';
  return p ?? 'Meeting';
}

function platformIcon(p) {
  if (p === 'google') return { icon: 'videocam',  iconColor: 'text-blue-400',    iconBg: 'bg-blue-500/10' };
  if (p === 'zoom')   return { icon: 'zoom_in',   iconColor: 'text-emerald-400', iconBg: 'bg-emerald-500/10' };
  if (p === 'teams')  return { icon: 'groups',    iconColor: 'text-blue-300',    iconBg: 'bg-blue-400/10' };
  return { icon: 'forum', iconColor: 'text-primary', iconBg: 'bg-primary/10' };
}

function formatTime(iso) {
  if (!iso) return '—';
  const d = new Date(iso);
  const now = new Date();
  const diffDays = Math.floor((now - d) / 86_400_000);
  if (diffDays === 0) return `Today, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  if (diffDays === 1) return `Yesterday, ${d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit' })}`;
  return d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

function formatDuration(start, end) {
  if (!start || !end) return '—';
  const mins = Math.round((new Date(end) - new Date(start)) / 60_000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function Dashboard() {
  const navigate = useNavigate();
  const { meetings, loading, error, reload } = useMeetings();
  const [url, setUrl] = useState('');
  const [sending, setSending] = useState(false);
  const [sendStatus, setSendStatus] = useState('');
  const [activeSessions, setActiveSessions] = useState([]);
  const eventSourceRef = useRef(null);

  // SSE — real-time session updates
  useEffect(() => {
    const es = new EventSource('/api/events');
    eventSourceRef.current = es;

    es.onmessage = e => {
      const data = JSON.parse(e.data);
      if (data.type === 'init') {
        setActiveSessions(data.sessions ?? []);
      } else if (data.type === 'session') {
        setActiveSessions(prev => {
          const existing = prev.find(s => s.sessionId === data.sessionId);
          if (data.status === 'done') {
            reload();
            return prev.filter(s => s.sessionId !== data.sessionId);
          }
          if (existing) return prev.map(s => s.sessionId === data.sessionId ? { ...s, status: data.status } : s);
          return [...prev, { sessionId: data.sessionId, status: data.status, meetingId: data.meetingId }];
        });
      }
    };

    es.onerror = () => {};
    return () => es.close();
  }, []);

  const sendBot = async () => {
    if (!url.trim()) return;
    setSending(true);
    setSendStatus('');
    try {
      const res = await fetch('/api/sessions', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url: url.trim() }),
      });
      const data = await res.json();
      if (res.ok) {
        setSendStatus('✅ Luna is joining the meeting…');
        setUrl('');
        reload();
      } else {
        setSendStatus(`❌ ${data.error || 'Failed to send bot'}`);
      }
    } catch {
      setSendStatus('❌ Could not reach backend');
    } finally {
      setSending(false);
    }
  };

  const activeSession = activeSessions[0] ?? null;
  const stats = computeStats(meetings);
  const recentMeetings = meetings.slice(0, 4);

  return (
    <AppLayout>
      <div className="px-6 md:px-12 py-10">
        {/* Hero join card */}
        <section className="max-w-6xl mx-auto mb-12">
          <div className="relative overflow-hidden rounded-xl bg-surface-container border border-outline-variant/10 shadow-2xl">
            <div className="absolute top-0 right-0 p-8 opacity-20 pointer-events-none">
              <span className="material-symbols-outlined text-[120px]">auto_awesome</span>
            </div>
            <div className="p-8 md:p-12 relative z-10">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 mb-10">
                <div>
                  <h1 className="text-3xl md:text-4xl font-black tracking-tight text-on-surface mb-2">Send Luna to a Meeting</h1>
                  <div className="flex items-center gap-2">
                    {activeSession ? (
                      <>
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-primary">
                          {activeSession.status === 'in-meeting' ? 'In Meeting' :
                           activeSession.status === 'recording'  ? 'Recording & Transcribing' :
                           activeSession.status === 'transcribing' ? 'Transcribing' :
                           'Starting…'}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="relative flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs font-bold uppercase tracking-widest text-on-surface-variant">Luna is Idle</span>
                      </>
                    )}
                  </div>
                </div>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
                <div className="md:col-span-9">
                  <label className="block text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-2 ml-1">Meeting URL</label>
                  <input
                    value={url}
                    onChange={e => setUrl(e.target.value)}
                    onKeyDown={e => e.key === 'Enter' && sendBot()}
                    className="w-full bg-surface-container-highest border-none rounded-xl px-4 py-4 text-on-surface placeholder:text-outline focus:ring-2 focus:ring-primary/50 transition-all"
                    placeholder="Paste meeting URL (Google Meet, Zoom, Teams…)"
                    type="url"
                  />
                </div>
                <div className="md:col-span-3 flex items-end">
                  <button
                    onClick={sendBot}
                    disabled={sending || !!activeSession}
                    className="w-full h-[56px] bg-[#7C3AED] text-white font-bold rounded-xl shadow-lg shadow-indigo-500/20 hover:shadow-indigo-500/40 hover:-translate-y-0.5 active:translate-y-0 transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                  >
                    {sending ? 'Sending…' : activeSession ? 'Luna is busy' : 'Join Meeting'}
                  </button>
                </div>
              </div>
              {sendStatus && <p className="mt-4 text-sm font-medium text-on-surface-variant">{sendStatus}</p>}
            </div>
          </div>
        </section>

        {/* Stats */}
        <section className="max-w-6xl mx-auto grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {loading ? (
            Array.from({ length: 3 }).map((_, i) => (
              <div key={i} className="bg-surface-container-low p-6 rounded-xl animate-pulse h-24" />
            ))
          ) : error ? (
            <div className="col-span-3 bg-error/10 border border-error/20 text-error rounded-xl p-4 text-sm font-medium">
              Failed to load stats — {error}
            </div>
          ) : stats.map(({ label, value, icon }) => (
            <div key={label} className="bg-surface-container-low p-6 rounded-xl flex items-center justify-between group hover:bg-surface-container transition-colors">
              <div>
                <p className="text-xs font-bold uppercase tracking-widest text-on-surface-variant mb-1">{label}</p>
                <h3 className="text-4xl font-black text-on-surface group-hover:text-primary transition-colors">{value}</h3>
              </div>
              <div className="w-12 h-12 rounded-full bg-surface-container-highest flex items-center justify-center text-primary">
                <span className="material-symbols-outlined">{icon}</span>
              </div>
            </div>
          ))}
        </section>

        {/* Recent meetings */}
        <section className="max-w-6xl mx-auto">
          <div className="flex items-center justify-between mb-8">
            <h2 className="text-2xl font-black tracking-tight text-on-surface">Recent Meetings</h2>
            <button onClick={() => navigate('/meetings')} className="text-primary text-xs font-bold uppercase tracking-widest hover:underline">See All</button>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {Array.from({ length: 4 }).map((_, i) => (
                <div key={i} className="bg-surface-container-low p-6 rounded-xl animate-pulse h-36" />
              ))}
            </div>
          ) : error ? (
            <div className="bg-error/10 border border-error/20 text-error rounded-xl p-4 text-sm font-medium">
              Failed to load meetings — {error}
            </div>
          ) : recentMeetings.length === 0 ? (
            <div className="bg-surface-container-low p-12 rounded-xl border border-outline-variant/5 text-center">
              <span className="material-symbols-outlined text-5xl text-outline mb-4 block">event_upcoming</span>
              <p className="text-on-surface-variant font-bold uppercase tracking-widest text-sm">No meetings yet</p>
              <p className="text-on-surface-variant text-sm mt-2">Paste a meeting URL above to get started.</p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {recentMeetings.map(m => {
                const { icon, iconColor, iconBg } = platformIcon(m.platform);
                const isActive = activeSessions.some(s => s.meetingId === m.id);
                return (
                  <div
                    key={m.id}
                    className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/5 hover:border-primary/20 transition-all group cursor-pointer"
                    onClick={() => navigate('/meetings')}
                  >
                    <div className="flex justify-between items-start mb-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-10 h-10 rounded-lg ${iconBg} flex items-center justify-center ${iconColor}`}>
                          <span className="material-symbols-outlined" style={{ fontVariationSettings: "'FILL' 1" }}>{icon}</span>
                        </div>
                        <div>
                          <h4 className="text-lg font-bold text-on-surface leading-tight">{m.title || platformToLabel(m.platform)}</h4>
                          <p className="text-on-surface-variant text-sm mt-1">{formatTime(m.start_time)}</p>
                        </div>
                      </div>
                      {isActive ? (
                        <span className="flex items-center gap-1 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest bg-primary/10 text-primary border border-primary/20">
                          <span className="relative flex h-2 w-2"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span><span className="relative inline-flex rounded-full h-2 w-2 bg-primary"></span></span>
                          Live
                        </span>
                      ) : (
                        <span className="bg-surface-container-highest px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-widest text-outline">
                          {formatDuration(m.start_time, m.end_time)}
                        </span>
                      )}
                    </div>
                    <div className="flex items-center justify-between pt-4 border-t border-outline-variant/10">
                      <div className="flex items-center gap-2">
                        {m.hasSummary && (
                          <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">Summary</span>
                        )}
                        {m.hasTranscript && (
                          <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">Transcript</span>
                        )}
                        {!m.hasSummary && !m.hasTranscript && !isActive && (
                          <span className="px-2 py-0.5 rounded-full bg-surface-container-highest text-outline text-[10px] font-bold uppercase tracking-wider">Recorded</span>
                        )}
                      </div>
                      <button className="bg-surface-container-highest hover:bg-primary hover:text-on-primary px-4 py-2 rounded-lg font-bold text-sm transition-all">View</button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

