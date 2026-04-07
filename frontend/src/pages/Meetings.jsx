import { useState, useEffect, useRef } from 'react';
import { marked } from 'marked';
import AppLayout from '../components/AppLayout';

marked.setOptions({ breaks: true });

function platformToLabel(p) {
  if (p === 'google') return 'Google Meet';
  if (p === 'zoom')   return 'Zoom';
  if (p === 'teams')  return 'Microsoft Teams';
  return p ?? 'Meeting';
}

function platformIcon(p) {
  if (p === 'google') return 'videocam';
  if (p === 'zoom')   return 'zoom_in';
  if (p === 'teams')  return 'groups';
  return 'forum';
}

function formatDate(iso) {
  if (!iso) return '—';
  return new Date(iso).toLocaleDateString('en-US', { weekday: 'long', month: 'short', day: 'numeric' });
}

function formatDuration(start, end) {
  if (!start || !end) return null;
  const mins = Math.round((new Date(end) - new Date(start)) / 60_000);
  if (mins < 60) return `${mins}m`;
  return `${Math.floor(mins / 60)}h ${mins % 60}m`;
}

export default function Meetings() {
  const [meetings, setMeetings]               = useState([]);
  const [listLoading, setListLoading]         = useState(true);
  const [listError, setListError]             = useState(null);
  const [selectedId, setSelectedId]           = useState(null);
  const [detail, setDetail]                   = useState(null);
  const [detailLoading, setDetailLoading]     = useState(false);
  const [detailError, setDetailError]         = useState(null);
  const [tab, setTab]                         = useState('summary');
  const [liveTranscripts, setLiveTranscripts] = useState({});
  const [partialText, setPartialText]         = useState({});
  const [activeSessions, setActiveSessions]   = useState([]);
  const eventSourceRef = useRef(null);

  // Load meetings list
  const loadList = async () => {
    try {
      const res = await fetch('/api/meetings');
      if (!res.ok) throw new Error(`Server error ${res.status}`);
      const data = await res.json();
      setMeetings(data);
      setListError(null);
      if (!selectedId && data.length > 0) setSelectedId(data[0].id);
    } catch (err) {
      setListError(err.message);
    } finally {
      setListLoading(false);
    }
  };

  useEffect(() => { loadList(); }, []);

  // Load detail when selection changes
  useEffect(() => {
    if (!selectedId) return;
    setDetailLoading(true);
    setDetailError(null);
    setDetail(null);
    fetch(`/api/meetings/${selectedId}`)
      .then(res => {
        if (!res.ok) throw new Error(`Server error ${res.status}`);
        return res.json();
      })
      .then(data => { setDetail(data); setDetailError(null); })
      .catch(err => setDetailError(err.message))
      .finally(() => setDetailLoading(false));
  }, [selectedId]);

  // SSE — live transcript + session updates
  useEffect(() => {
    const es = new EventSource('/api/events');
    eventSourceRef.current = es;

    es.onmessage = e => {
      const data = JSON.parse(e.data);
      if (data.type === 'init') {
        setActiveSessions(data.sessions ?? []);
      } else if (data.type === 'session') {
        if (data.status === 'done') {
          setActiveSessions(prev => prev.filter(s => s.sessionId !== data.sessionId));
          // Reload the meeting that just finished
          loadList();
          if (selectedId === data.meetingId) {
            fetch(`/api/meetings/${data.meetingId}`)
              .then(r => r.ok ? r.json() : null)
              .then(d => { if (d) setDetail(d); })
              .catch(() => {});
          }
        } else {
          setActiveSessions(prev => {
            const exists = prev.find(s => s.sessionId === data.sessionId);
            if (exists) return prev.map(s => s.sessionId === data.sessionId ? { ...s, status: data.status } : s);
            return [...prev, { sessionId: data.sessionId, status: data.status, meetingId: data.meetingId }];
          });
        }
      } else if (data.type === 'transcript') {
        if (data.isFinal) {
          setLiveTranscripts(prev => ({
            ...prev,
            [data.meetingId]: (prev[data.meetingId] ?? '') + (prev[data.meetingId] ? ' ' : '') + data.text,
          }));
          setPartialText(prev => ({ ...prev, [data.meetingId]: '' }));
        } else {
          setPartialText(prev => ({ ...prev, [data.meetingId]: data.text }));
        }
      }
    };

    es.onerror = () => {};
    return () => es.close();
  }, [selectedId]);

  const selectedMeeting = meetings.find(m => m.id === selectedId) ?? null;
  const isActive = activeSessions.some(s => s.meetingId === selectedId);
  const activeStatus = activeSessions.find(s => s.meetingId === selectedId)?.status ?? null;

  const liveText = liveTranscripts[selectedId] ?? '';
  const livePartial = partialText[selectedId] ?? '';

  const transcriptContent = isActive
    ? (liveText + (livePartial ? ' ' + livePartial : ''))
    : (detail?.transcript ?? null);

  const summaryHtml = detail?.summary ? marked.parse(detail.summary) : null;

  return (
    <AppLayout>
      <div className="h-[calc(100vh-4rem)] flex overflow-hidden">
        {/* Left: meeting list */}
        <section className="w-[380px] bg-surface-container-low border-r border-outline-variant/10 flex flex-col h-full flex-shrink-0">
          <div className="p-6 pb-4">
            <h3 className="text-xl font-bold text-on-surface tracking-tight">Recent Sessions</h3>
          </div>

          <div className="flex-1 overflow-y-auto px-4 space-y-2 pb-6 no-scrollbar">
            {listLoading ? (
              Array.from({ length: 5 }).map((_, i) => (
                <div key={i} className="p-4 rounded-xl bg-surface-container-highest animate-pulse h-24" />
              ))
            ) : listError ? (
              <div className="p-4 rounded-xl bg-error/10 border border-error/20 text-error text-sm">
                {listError}
              </div>
            ) : meetings.length === 0 ? (
              <div className="p-6 text-center text-on-surface-variant text-sm">
                No meetings yet
              </div>
            ) : meetings.map(m => {
              const active = activeSessions.some(s => s.meetingId === m.id);
              return (
                <div
                  key={m.id}
                  onClick={() => setSelectedId(m.id)}
                  className={`p-4 rounded-xl transition-all cursor-pointer ${
                    selectedId === m.id
                      ? 'bg-surface-container-highest border border-primary/20 shadow-xl shadow-primary/5'
                      : 'hover:bg-surface-container group'
                  }`}
                >
                  <div className="flex justify-between items-start mb-2">
                    <h4 className="font-bold text-on-surface text-sm leading-snug">{m.title || platformToLabel(m.platform)}</h4>
                    <span
                      className={`material-symbols-outlined text-xl ${selectedId === m.id ? 'text-primary' : 'text-slate-500'}`}
                      style={selectedId === m.id ? { fontVariationSettings: "'FILL' 1" } : {}}
                    >
                      {platformIcon(m.platform)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3 text-xs text-on-surface-variant font-medium mb-3">
                    <span className="flex items-center gap-1">
                      <span className="material-symbols-outlined text-[14px]">calendar_today</span>
                      {new Date(m.created_at).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}
                    </span>
                    {m.end_time && m.start_time && (
                      <span className="flex items-center gap-1">
                        <span className="material-symbols-outlined text-[14px]">schedule</span>
                        {formatDuration(m.start_time, m.end_time)}
                      </span>
                    )}
                  </div>
                  {active ? (
                    <span className="flex items-center gap-1 px-2 py-0.5 rounded-full bg-primary/10 text-primary text-[10px] font-bold uppercase tracking-wider border border-primary/20 w-fit">
                      <span className="relative flex h-1.5 w-1.5"><span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span><span className="relative inline-flex rounded-full h-1.5 w-1.5 bg-primary"></span></span>
                      Live
                    </span>
                  ) : m.hasSummary ? (
                    <span className="px-2 py-0.5 rounded-full bg-emerald-500/10 text-emerald-400 text-[10px] font-bold uppercase tracking-wider border border-emerald-500/20">Summarized</span>
                  ) : m.hasTranscript ? (
                    <span className="px-2 py-0.5 rounded-full bg-blue-500/10 text-blue-400 text-[10px] font-bold uppercase tracking-wider border border-blue-500/20">Transcribed</span>
                  ) : (
                    <span className="px-2 py-0.5 rounded-full bg-surface-container text-outline text-[10px] font-bold uppercase tracking-wider">Recorded</span>
                  )}
                </div>
              );
            })}
          </div>
        </section>

        {/* Right: detail */}
        <section className="flex-1 bg-surface flex flex-col overflow-hidden relative">
          <div className="absolute -top-24 -right-24 w-96 h-96 bg-primary/5 rounded-full blur-[100px] pointer-events-none"></div>

          {!selectedMeeting ? (
            <div className="flex-1 flex items-center justify-center text-on-surface-variant">
              <div className="text-center">
                <span className="material-symbols-outlined text-5xl block mb-4 text-outline">event_note</span>
                <p className="font-bold uppercase tracking-widest text-sm">Select a meeting to view</p>
              </div>
            </div>
          ) : (
            <>
              <div className="p-8 pb-0 flex-shrink-0">
                <div className="flex justify-between items-start mb-6">
                  <div>
                    <nav className="flex items-center gap-2 text-xs text-slate-500 mb-2 font-bold uppercase tracking-widest">
                      <span>Meetings</span>
                      <span className="material-symbols-outlined text-[12px]">chevron_right</span>
                      <span className="text-slate-300">{selectedMeeting.title || platformToLabel(selectedMeeting.platform)}</span>
                    </nav>
                    <h1 className="text-3xl font-extrabold text-on-surface tracking-tight mb-1">
                      {selectedMeeting.title || platformToLabel(selectedMeeting.platform)}
                    </h1>
                    <p className="text-on-surface-variant font-medium">
                      {formatDate(selectedMeeting.start_time)}
                      {selectedMeeting.end_time && selectedMeeting.start_time && ` · ${formatDuration(selectedMeeting.start_time, selectedMeeting.end_time)}`}
                      {isActive && (
                        <span className="ml-2 text-primary font-bold">
                          · {activeStatus === 'recording' ? 'Recording & Transcribing' : 'In Progress'}
                        </span>
                      )}
                    </p>
                  </div>
                </div>
                <div className="flex gap-8 border-b border-outline-variant/10">
                  {['summary', 'transcript'].map(t => (
                    <button
                      key={t}
                      onClick={() => setTab(t)}
                      className={`pb-4 text-sm font-medium capitalize transition-colors ${tab === t ? 'text-primary font-bold border-b-2 border-primary' : 'text-on-surface-variant hover:text-on-surface'}`}
                    >
                      {t}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex-1 overflow-y-auto p-8 pt-6 no-scrollbar">
                {detailLoading ? (
                  <div className="space-y-4">
                    {Array.from({ length: 3 }).map((_, i) => (
                      <div key={i} className="h-24 rounded-xl bg-surface-container-low animate-pulse" />
                    ))}
                  </div>
                ) : detailError ? (
                  <div className="bg-error/10 border border-error/20 text-error rounded-xl p-4 text-sm font-medium">
                    Failed to load meeting — {detailError}
                  </div>
                ) : tab === 'summary' ? (
                  <div className="max-w-4xl space-y-6">
                    {isActive && (
                      <div className="p-4 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-3">
                        <span className="relative flex h-3 w-3 flex-shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                        </span>
                        <p className="text-sm text-on-surface-variant">
                          Meeting in progress — summary will generate automatically when the call ends.
                        </p>
                      </div>
                    )}
                    {summaryHtml ? (
                      <div
                        className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/5 prose prose-invert prose-sm max-w-none leading-relaxed"
                        dangerouslySetInnerHTML={{ __html: summaryHtml }}
                      />
                    ) : !isActive ? (
                      <div className="bg-surface-container-low p-12 rounded-xl border border-outline-variant/5 text-center">
                        <span className="material-symbols-outlined text-5xl text-outline mb-4 block">description</span>
                        <p className="text-on-surface-variant font-bold uppercase tracking-widest text-sm">No summary available</p>
                        <p className="text-on-surface-variant text-sm mt-2">Summary is generated automatically after the meeting ends.</p>
                      </div>
                    ) : null}
                  </div>
                ) : (
                  /* Transcript tab */
                  <div className="max-w-4xl">
                    {isActive && (
                      <div className="mb-4 p-3 rounded-xl bg-primary/5 border border-primary/20 flex items-center gap-3">
                        <span className="relative flex h-3 w-3 flex-shrink-0">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-primary opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-primary"></span>
                        </span>
                        <p className="text-xs font-bold text-primary uppercase tracking-widest">Live transcription active</p>
                      </div>
                    )}
                    <div className="bg-surface-container-low p-6 rounded-xl border border-outline-variant/5">
                      {transcriptContent ? (
                        <p className="text-on-surface-variant text-sm leading-relaxed font-mono whitespace-pre-wrap">
                          {isActive && liveText}
                          {isActive && livePartial && (
                            <span className="text-on-surface-variant/50 italic"> {livePartial}</span>
                          )}
                          {!isActive && transcriptContent}
                        </p>
                      ) : (
                        <p className="text-on-surface-variant text-sm font-medium">
                          {isActive ? 'Waiting for speech…' : 'No transcript available.'}
                        </p>
                      )}
                    </div>
                  </div>
                )}
              </div>
            </>
          )}
        </section>
      </div>
    </AppLayout>
  );
}

