import { chromium } from 'playwright';
import { AzureOpenAI } from 'openai';
import { spawn } from 'child_process';
import { PrismaClient } from '@prisma/client';
import os from 'os';
import path from 'path';
import fs from 'fs';
import { fileURLToPath } from 'url';
import 'dotenv/config';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const SESSION_FILE = path.join(__dirname, 'session.json');
const prisma = new PrismaClient();

// ─── CLI args ─────────────────────────────────────────────────────────
const MEETING_URL = process.argv[2];
const MEETING_ID  = process.argv[3];

if (!MEETING_URL || !MEETING_ID) {
  console.error('Usage: node luna.js <meeting-url> <meeting-id>');
  process.exit(1);
}

// ─── Azure OpenAI clients ─────────────────────────────────────────────
// Summarization client (chat completions)
const openaiClient = new AzureOpenAI({
  apiKey:     process.env.AZURE_OPENAI_API_KEY,
  endpoint:   process.env.AZURE_OPENAI_ENDPOINT,
  apiVersion: process.env.AZURE_OPENAI_API_VERSION || '2024-12-01-preview',
});

// Transcription client (audio/transcriptions — gpt-4o-transcribe-diarize)
const transcriptionClient = new AzureOpenAI({
  apiKey:     process.env.AZURE_OPENAI_API_KEY,
  endpoint:   process.env.AZURE_OPENAI_ENDPOINT,
  apiVersion: process.env.AZURE_TRANSCRIPTION_API_VERSION || '2025-03-01-preview',
  deployment: process.env.AZURE_TRANSCRIPTION_DEPLOYMENT || 'gpt-4o-transcribe-diarize',
});

// ─── Retry helper ─────────────────────────────────────────────────────
async function withRetry(fn, label, maxAttempts = 3) {
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      return await fn();
    } catch (err) {
      if (attempt === maxAttempts) throw err;
      const delay = attempt * 2000;
      console.error(`[Luna] ${label} failed (attempt ${attempt}/${maxAttempts}): ${err.message}. Retrying in ${delay / 1000}s…`);
      await new Promise(r => setTimeout(r, delay));
    }
  }
}

// ─── Detect platform ──────────────────────────────────────────────────
function detectPlatform(url) {
  if (url.includes('meet.google.com')) return 'google';
  if (url.includes('zoom.us'))         return 'zoom';
  if (url.includes('teams.microsoft.com') || url.includes('teams.live.com')) return 'teams';
  throw new Error('Unsupported platform. Provide a Google Meet, Zoom, or Teams URL.');
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 1 — JOIN MEETING
// ═══════════════════════════════════════════════════════════════════════
async function joinMeeting(url) {
  const platform = detectPlatform(url);
  console.log(`[Luna] Detected platform: ${platform}`);

  const browser = await chromium.launch({
    headless: false,
    args: [
      '--use-fake-ui-for-media-stream',
      '--disable-blink-features=AutomationControlled',
      '--no-sandbox',
    ],
  });

  const hasSavedSession = fs.existsSync(SESSION_FILE);
  if (hasSavedSession) console.log('[Luna] Loading saved session…');

  const ctx = await browser.newContext({
    permissions: ['microphone', 'camera'],
    userAgent: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    ...(hasSavedSession ? { storageState: SESSION_FILE } : {}),
  });

  await ctx.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  const page = await ctx.newPage();

  if (platform === 'google') await joinGoogleMeet(page, url);
  if (platform === 'zoom')   await joinZoom(page, url);
  if (platform === 'teams')  await joinTeams(page, url);

  return { browser, page };
}

// ── Google Meet ────────────────────────────────────────────────────────
async function joinGoogleMeet(page, url) {
  const hasSavedSession = fs.existsSync(SESSION_FILE);

  if (!hasSavedSession) {
    console.log('[Luna] No saved session — signing in with credentials…');
    await page.goto('https://accounts.google.com', { waitUntil: 'domcontentloaded', timeout: 30000 });
    await page.waitForSelector('input[type="email"]', { timeout: 15000 });
    await page.fill('input[type="email"]', process.env.GOOGLE_EMAIL);
    await page.click('#identifierNext');
    await page.waitForSelector('input[type="password"]', { visible: true, timeout: 15000 });
    await page.waitForTimeout(500);
    await page.fill('input[type="password"]', process.env.GOOGLE_PASSWORD);
    await page.click('#passwordNext');
    try {
      await page.waitForURL(u => !u.includes('accounts.google.com'), { timeout: 20000 });
    } catch {
      if (page.url().includes('accounts.google.com')) {
        console.error('[Luna] Google sign-in stalled — check credentials or 2FA');
      }
    }
    console.log('[Luna] Signed in ✓');
  } else {
    await page.goto('https://myaccount.google.com', { waitUntil: 'domcontentloaded', timeout: 20000 });
    if (page.url().includes('accounts.google.com')) {
      console.warn('[Luna] Saved session expired — falling back to credential login.');
      await page.waitForSelector('input[type="email"]', { timeout: 15000 });
      await page.fill('input[type="email"]', process.env.GOOGLE_EMAIL);
      await page.click('#identifierNext');
      await page.waitForSelector('input[type="password"]', { visible: true, timeout: 15000 });
      await page.waitForTimeout(500);
      await page.fill('input[type="password"]', process.env.GOOGLE_PASSWORD);
      await page.click('#passwordNext');
      await page.waitForURL(u => !u.includes('accounts.google.com'), { timeout: 20000 }).catch(() => {});
    }
    console.log('[Luna] Session restored ✓');
  }

  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  console.log('[Luna] Waiting for Meet pre-join screen…');
  await page.waitForTimeout(3000);

  for (const txt of ['Got it', 'Accept all', 'Dismiss']) {
    const btn = page.getByRole('button', { name: new RegExp(txt, 'i') }).first();
    if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) await btn.click();
  }

  for (const label of ['Turn off microphone', 'Mute microphone', 'microphone']) {
    const btn = page.getByRole('button', { name: new RegExp(label, 'i') }).first();
    if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) { await btn.click(); break; }
  }
  for (const label of ['Turn off camera', 'Stop camera', 'camera']) {
    const btn = page.getByRole('button', { name: new RegExp(label, 'i') }).first();
    if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) { await btn.click(); break; }
  }

  console.log('[Luna] Clicking join button…');
  let joined = false;
  for (const label of ['Join now', 'Ask to join', 'Join']) {
    const btn = page.getByRole('button', { name: new RegExp(label, 'i') }).first();
    if (await btn.isVisible({ timeout: 3000 }).catch(() => false)) {
      await btn.click();
      joined = true;
      break;
    }
  }
  if (!joined) throw new Error('Could not find Join button on Google Meet pre-join screen');

  await page.waitForSelector(
    '[data-call-ended="false"], [aria-label*="Leave call"], [aria-label*="leave"]',
    { timeout: 20000 }
  ).catch(() => console.warn('[Luna] Join confirmation selector not found — may still be in lobby'));

  console.log('[Luna] Joined Google Meet ✓');
}

// ── Zoom ───────────────────────────────────────────────────────────────
async function joinZoom(page, url) {
  const webUrl = url.replace('zoom.us/j/', 'zoom.us/wc/join/');
  console.log('[Luna] Navigating to Zoom web client…');
  await page.goto(webUrl, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(3000);

  const nameField = page.locator('input[placeholder*="name" i], input[id*="input-for-name" i]').first();
  if (await nameField.isVisible({ timeout: 5000 }).catch(() => false)) {
    await nameField.fill('Luna (Bot)');
  }

  const agreeBtn = page.locator('button:has-text("I Agree"), button:has-text("Agree")').first();
  if (await agreeBtn.isVisible({ timeout: 3000 }).catch(() => false)) await agreeBtn.click();

  console.log('[Luna] Clicking Zoom join button…');
  const joinBtn = page.locator('button:has-text("Join"), button:has-text("Join Meeting")').first();
  await joinBtn.waitFor({ state: 'visible', timeout: 15000 });
  await joinBtn.click();

  await page.waitForTimeout(2000);
  for (const txt of ['Got it', 'OK', 'Later']) {
    const btn = page.locator(`button:has-text("${txt}")`).first();
    if (await btn.isVisible({ timeout: 1000 }).catch(() => false)) await btn.click();
  }
  const muteBtn = page.locator('button[aria-label*="mute" i], button:has-text("Mute")').first();
  if (await muteBtn.isVisible({ timeout: 3000 }).catch(() => false)) await muteBtn.click();

  console.log('[Luna] Joined Zoom ✓');
}

// ── Microsoft Teams ────────────────────────────────────────────────────
async function joinTeams(page, url) {
  console.log('[Luna] Navigating to Teams…');
  await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 30000 });
  await page.waitForTimeout(4000);

  const browserBtn = page.locator(
    'button:has-text("Continue on this browser"), a:has-text("Continue on this browser")'
  ).first();
  if (await browserBtn.isVisible({ timeout: 5000 }).catch(() => false)) {
    await browserBtn.click();
    await page.waitForTimeout(2000);
  }

  const nameField = page.locator('input[placeholder*="name" i], input[data-tid*="name" i]').first();
  if (await nameField.isVisible({ timeout: 8000 }).catch(() => false)) {
    await nameField.fill('Luna (Bot)');
  }

  for (const label of ['camera', 'Camera']) {
    const btn = page.locator(`button[aria-label*="${label}"], button[title*="${label}"]`).first();
    if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) { await btn.click(); break; }
  }
  for (const label of ['microphone', 'mic', 'Microphone']) {
    const btn = page.locator(`button[aria-label*="${label}"], button[title*="${label}"]`).first();
    if (await btn.isVisible({ timeout: 2000 }).catch(() => false)) { await btn.click(); break; }
  }

  console.log('[Luna] Clicking Teams join button…');
  const joinBtn = page.locator('button:has-text("Join now"), button:has-text("Join")').first();
  await joinBtn.waitFor({ state: 'visible', timeout: 15000 });
  await joinBtn.click();

  console.log('[Luna] Joined Microsoft Teams ✓');
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 2 — RECORD AUDIO IN CHUNKS + TRANSCRIBE VIA AZURE OPENAI
// ═══════════════════════════════════════════════════════════════════════

// Transcribe a single WAV file using gpt-4o-transcribe-diarize
async function transcribeChunk(filePath) {
  const deployment = process.env.AZURE_TRANSCRIPTION_DEPLOYMENT || 'gpt-4o-transcribe-diarize';
  const result = await withRetry(
    () => transcriptionClient.audio.transcriptions.create({
      file: fs.createReadStream(filePath),
      model: deployment,
    }),
    `Transcription of ${path.basename(filePath)}`
  );
  return result.text ?? '';
}

// Record audio in 30s WAV segments; transcribe each completed chunk in parallel
// and emit [TRANSCRIPT:final] lines that server.js intercepts and broadcasts via SSE.
function startChunkedRecording() {
  if (!process.env.AZURE_OPENAI_API_KEY) throw new Error('AZURE_OPENAI_API_KEY is not set in .env');

  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'luna-'));

  const ffmpeg = spawn('ffmpeg', [
    '-f', 'avfoundation',
    '-i', ':BlackHole 2ch',
    '-ac', '1',
    '-ar', '16000',
    '-f', 'segment',
    '-segment_time', '30',
    `${tmpDir}/chunk_%03d.wav`,
  ]);

  ffmpeg.stderr.on('data', () => {}); // suppress verbose ffmpeg output
  console.log('[Luna] Streaming audio in 30s chunks for transcription…');

  const transcribed = new Set();
  const finalParts  = [];

  // Poll every 5s — transcribe all completed chunks (all except the last, still-open file)
  const poll = setInterval(async () => {
    let files;
    try { files = fs.readdirSync(tmpDir).filter(f => f.endsWith('.wav')).sort(); } catch { return; }
    const completed = files.slice(0, -1); // last file is still being written
    for (const f of completed) {
      if (transcribed.has(f)) continue;
      transcribed.add(f);
      const fp = path.join(tmpDir, f);
      process.stdout.write(`[TRANSCRIPT:partial] [Transcribing ${f}…]\n`);
      try {
        const text = await transcribeChunk(fp);
        if (text) {
          finalParts.push(text);
          process.stdout.write(`[TRANSCRIPT:final] ${text}\n`);
        }
      } catch (err) {
        console.error(`[Luna] Transcription failed for ${f}: ${err.message}`);
      }
    }
  }, 5000);

  const stop = async () => {
    clearInterval(poll);
    ffmpeg.kill('SIGINT');
    // Give FFmpeg 2s to flush and close the final segment
    await new Promise(r => setTimeout(r, 2000));

    let files;
    try { files = fs.readdirSync(tmpDir).filter(f => f.endsWith('.wav')).sort(); } catch { files = []; }

    for (const f of files) {
      if (transcribed.has(f)) continue;
      const fp = path.join(tmpDir, f);
      try {
        const text = await transcribeChunk(fp);
        if (text) {
          finalParts.push(text);
          process.stdout.write(`[TRANSCRIPT:final] ${text}\n`);
        }
      } catch (err) {
        console.error(`[Luna] Transcription failed for ${f}: ${err.message}`);
      }
    }

    // Clean up temp audio files
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}

    return finalParts.join(' ').trim();
  };

  return { stop };
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 3 — SUMMARIZE WITH AZURE OPENAI
// ═══════════════════════════════════════════════════════════════════════
async function summarize(transcript) {
  if (!transcript) {
    console.warn('[Luna] Empty transcript — skipping summary');
    return '';
  }

  const deployment = process.env.AZURE_OPENAI_DEPLOYMENT || 'gpt-4o-mini';
  console.log(`[Luna] Transcribing complete. Generating summary (${deployment})…`);

  const response = await withRetry(() =>
    openaiClient.chat.completions.create({
      model: deployment,
      max_completion_tokens: 2000,
      messages: [
        { role: 'system', content: 'You are Luna, a professional AI meeting assistant.' },
        {
          role: 'user',
          content: `Here is a meeting transcript:\n\n${transcript}\n\nProduce a structured meeting summary with these exact sections:\n\n# Meeting Summary\n3-5 sentences covering what the meeting was about.\n\n# Key Decisions\nBullet list of decisions made.\n\n# Action Items\nEach item as: - [Owner if mentioned] — Task — Deadline if mentioned\n\n# Open Questions & Blockers\nAny unresolved items or blockers raised.`,
        },
      ],
    }),
    'Azure OpenAI summarization'
  );

  return response.choices[0].message.content ?? '';
}

// ═══════════════════════════════════════════════════════════════════════
// PHASE 2.5 — WAIT FOR MEETING END
// ═══════════════════════════════════════════════════════════════════════
async function waitForMeetingEnd(page) {
  console.log('[Luna] Watching for meeting end…');
  while (true) {
    await new Promise(r => setTimeout(r, 5000));
    try {
      const ended = await page.evaluate(() => {
        const body = document.body?.innerText || '';
        return (
          body.includes("You've left the call") ||
          body.includes("The call has ended") ||
          body.includes("You've been removed") ||
          body.includes("Return to home screen") ||
          document.querySelector('[data-call-ended="true"]') !== null
        );
      });
      if (ended) { console.log('[Luna] Meeting ended — starting wrap-up…'); return; }

      const currentUrl = page.url();
      if (!currentUrl.includes('meet.google.com') || currentUrl === 'https://meet.google.com/') {
        console.log('[Luna] Page left meeting URL — assuming call ended.');
        return;
      }
    } catch {
      console.log('[Luna] Page closed — assuming call ended.');
      return;
    }
  }
}

// ═══════════════════════════════════════════════════════════════════════
// MAIN RUN
// ═══════════════════════════════════════════════════════════════════════
async function run() {
  let browser, page;
  try {
    const result = await joinMeeting(MEETING_URL);
    browser = result.browser;
    page    = result.page;
  } catch (err) {
    console.error('[Luna] Failed to join meeting:', err.message);
    await prisma.$disconnect();
    process.exit(1);
  }

  // Only create the DB record AFTER the bot has successfully joined
  // so that failed/test attempts don't pollute the meetings list.
  const platform = detectPlatform(MEETING_URL);
  try {
    await prisma.meeting.upsert({
      where: { id: MEETING_ID },
      create: {
        id: MEETING_ID,
        title: `Meeting on ${new Date().toLocaleString('en-US', { dateStyle: 'medium', timeStyle: 'short' })}`,
        platform,
        start_time: new Date(),
      },
      update: { start_time: new Date() },
    });
  } catch (err) {
    console.error('[Luna] DB error creating meeting record:', err.message);
  }

  let recording;
  try {
    recording = startChunkedRecording();
  } catch (err) {
    console.error('[Luna] Failed to start audio recording:', err.message);
    await browser.close().catch(() => {});
    await prisma.$disconnect();
    process.exit(1);
  }

  console.log('[Luna] In meeting. Will auto-stop when meeting ends.');
  console.log('[Luna] (Press Ctrl+C to stop manually)\n');

  let wrapping = false;
  const wrap = async () => {
    if (wrapping) return;
    wrapping = true;
    console.log('\n[Luna] Wrapping up…');

    await browser.close().catch(() => {});
    const transcript = await recording.stop();

    let summary = '';
    try {
      summary = await summarize(transcript);
    } catch (err) {
      console.error('[Luna] Azure OpenAI summarization failed:', err.message);
    }

    const endTime = new Date();
    try {
      await prisma.meeting.update({
        where: { id: MEETING_ID },
        data: {
          end_time:   endTime,
          transcript: transcript || null,
          summary:    summary   || null,
        },
      });
      console.log('[Luna] Summary saved → PostgreSQL');
    } catch (err) {
      console.error('[Luna] DB error saving meeting results:', err.message);
    }

    await prisma.$disconnect();
    console.log(`\n[Luna] Done. Meeting ${MEETING_ID} saved to database.`);
    process.exit(0);
  };

  process.on('SIGINT', wrap);
  await waitForMeetingEnd(page);
  await wrap();
}


run();
