import express from 'express';
import { spawn } from 'child_process';
import { PrismaClient } from '@prisma/client';
import { randomUUID } from 'crypto';
import path from 'path';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const prisma = new PrismaClient();

app.use(express.json());

app.use((req, res, next) => {
  const origin = req.headers.origin;
  const allowed = ['http://localhost:5173', 'http://localhost:3000'];
  if (origin && allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
    res.setHeader('Access-Control-Allow-Methods', 'GET,POST,DELETE,OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');
  }
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

// ── In-memory session state ──────────────────────────────────────────
const sessions = new Map();
const sseClients = new Set();

function broadcast(data) {
  const msg = `data: ${JSON.stringify(data)}\n\n`;
  for (const client of sseClients) client.write(msg);
}

function detectPlatform(url) {
  if (url.includes('meet.google.com')) return 'google';
  if (url.includes('zoom.us')) return 'zoom';
  if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) return 'teams';
  return null;
}

function isValidUUID(id) {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(id);
}

// ── Routes ────────────────────────────────────────────────────────────

// POST /api/sessions — create DB record + launch bot
app.post('/api/sessions', (req, res) => {
  const { url } = req.body ?? {};
  if (!url || typeof url !== 'string') {
    return res.status(400).json({ error: 'Meeting URL is required' });
  }
  const platform = detectPlatform(url);
  if (!platform) {
    return res.status(400).json({ error: 'Unsupported platform. Use Google Meet, Zoom, or Teams.' });
  }

  // Generate the meeting ID here; luna.js will create the DB record only after it joins
  const meetingId = randomUUID();
  const proc = spawn('node', ['luna.js', url, meetingId], { cwd: __dirname });

  const session = {
    sessionId: meetingId,
    url,
    platform,
    status: 'starting',
    meetingId,
    proc,
    startTime: Date.now(),
  };
  sessions.set(meetingId, session);

  proc.stdout.on('data', chunk => {
    for (const line of chunk.toString().split('\n').filter(Boolean)) {
      const partial = line.match(/^\[TRANSCRIPT:partial\] (.+)$/);
      const final = line.match(/^\[TRANSCRIPT:final\] (.+)$/);

      if (partial) {
        broadcast({ type: 'transcript', meetingId, text: partial[1], isFinal: false });
        continue;
      }
      if (final) {
        broadcast({ type: 'transcript', meetingId, text: final[1], isFinal: true });
        continue;
      }

      if (/Joined .*(Meet|Zoom|Teams)/i.test(line)) session.status = 'in-meeting';
      else if (line.includes('Streaming audio in 30s')) session.status = 'recording';
      else if (line.includes('Transcribing'))           session.status = 'transcribing';
      else if (line.includes('Summary saved'))          session.status = 'done';

      console.log(`[Luna:${meetingId.slice(0, 8)}] ${line}`);
      broadcast({ type: 'session', sessionId: meetingId, status: session.status, meetingId, log: line });
    }
  });

  // Forward all bot errors to server console so failures are visible
  proc.stderr.on('data', chunk => {
    const text = chunk.toString().trim();
    if (text) console.error(`[Luna:${meetingId.slice(0, 8)}] ERR: ${text}`);
  });

  proc.on('exit', (code) => {
    if (session.status !== 'done') session.status = 'done';
    if (code !== 0) {
      console.error(`[Luna:${meetingId.slice(0, 8)}] Process exited with code ${code}`);
    }
    broadcast({ type: 'session', sessionId: meetingId, status: 'done', meetingId });
    sessions.delete(meetingId);
  });

  res.json({ sessionId: meetingId, meetingId, platform, status: 'starting' });
});

// DELETE /api/sessions/:id — stop the bot (triggers wrap-up)
app.delete('/api/sessions/:id', (req, res) => {
  const session = sessions.get(req.params.id);
  if (!session) return res.status(404).json({ error: 'Session not found' });
  session.proc.kill('SIGINT');
  res.json({ ok: true });
});

// GET /api/sessions — active sessions
app.get('/api/sessions', (_req, res) => {
  res.json([...sessions.values()].map(({ sessionId, url, platform, status, meetingId, startTime }) =>
    ({ sessionId, url, platform, status, meetingId, startTime })
  ));
});

// GET /api/meetings — all meetings from DB (no transcripts/summaries in list)
app.get('/api/meetings', async (_req, res) => {
  try {
    const rows = await prisma.meeting.findMany({
      orderBy: { created_at: 'desc' },
      select: {
        id: true,
        title: true,
        platform: true,
        start_time: true,
        end_time: true,
        created_at: true,
        transcript: true,
        summary: true,
      },
    });

    const activeSessions = sessions;
    res.json(rows.map(m => ({
      id: m.id,
      title: m.title,
      platform: m.platform,
      start_time: m.start_time,
      end_time: m.end_time,
      created_at: m.created_at,
      hasSummary: m.summary !== null && m.summary !== '',
      hasTranscript: m.transcript !== null && m.transcript !== '',
      status: activeSessions.has(m.id)
        ? (activeSessions.get(m.id)?.status ?? 'in-meeting')
        : (m.end_time ? 'done' : 'recorded'),
    })));
  } catch (err) {
    console.error('[Luna API] DB error listing meetings:', err.message);
    res.status(500).json({ error: 'Database unavailable' });
  }
});

// GET /api/meetings/:id — single meeting with full transcript + summary
app.get('/api/meetings/:id', async (req, res) => {
  if (!isValidUUID(req.params.id)) {
    return res.status(400).json({ error: 'Invalid meeting ID' });
  }
  try {
    const meeting = await prisma.meeting.findUnique({ where: { id: req.params.id } });
    if (!meeting) return res.status(404).json({ error: 'Meeting not found' });
    const activeSession = sessions.get(meeting.id);
    res.json({
      ...meeting,
      hasSummary: meeting.summary !== null && meeting.summary !== '',
      hasTranscript: meeting.transcript !== null && meeting.transcript !== '',
      status: activeSession
        ? (activeSession.status ?? 'in-meeting')
        : (meeting.end_time ? 'done' : 'recorded'),
    });
  } catch (err) {
    console.error('[Luna API] DB error getting meeting:', err.message);
    res.status(500).json({ error: 'Database unavailable' });
  }
});

// POST /api/meetings — programmatic meeting creation
app.post('/api/meetings', async (req, res) => {
  const { title, platform, start_time, end_time, transcript, summary } = req.body ?? {};
  try {
    const meeting = await prisma.meeting.create({
      data: {
        title,
        platform,
        start_time: start_time ? new Date(start_time) : undefined,
        end_time: end_time ? new Date(end_time) : undefined,
        transcript,
        summary,
      },
    });
    res.status(201).json(meeting);
  } catch (err) {
    console.error('[Luna API] DB error creating meeting:', err.message);
    res.status(500).json({ error: 'Database unavailable' });
  }
});

// GET /api/events — SSE stream for real-time updates
app.get('/api/events', (req, res) => {
  res.setHeader('Content-Type', 'text/event-stream');
  res.setHeader('Cache-Control', 'no-cache');
  res.setHeader('Connection', 'keep-alive');
  res.flushHeaders();

  sseClients.add(res);

  const activeSessions = [...sessions.values()].map(
    ({ sessionId, url, platform, status, meetingId, startTime }) =>
      ({ sessionId, url, platform, status, meetingId, startTime })
  );
  res.write(`data: ${JSON.stringify({ type: 'init', sessions: activeSessions })}\n\n`);

  const hb = setInterval(() => res.write(': ping\n\n'), 25000);
  req.on('close', () => { sseClients.delete(res); clearInterval(hb); });
});

// Serve the production frontend build
import fs from 'fs';
const distPath = path.join(__dirname, '..', 'frontend', 'dist');
if (fs.existsSync(distPath)) {
  const { default: serveStatic } = await import('serve-static');
  app.use(serveStatic(distPath));
  app.get('/{*path}', (_req, res) => res.sendFile(path.join(distPath, 'index.html')));
}

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log(`\n🌙  Luna API  →  http://localhost:${PORT}\n`);
});
