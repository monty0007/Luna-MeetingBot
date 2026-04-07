/**
 * save-session.js
 * Run this ONCE to log into Google and save cookies.
 * After this, luna.js will reuse the saved session automatically.
 *
 * Usage: node backend/save-session.js
 */

import { chromium } from 'playwright';
import { fileURLToPath } from 'url';
import path from 'path';
import readline from 'readline';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const PROFILE_DIR = path.join(__dirname, 'chrome-profile');
const SESSION_FILE = path.join(__dirname, 'session.json');

// Launch with a persistent profile + stealth so Google doesn't block it
const ctx = await chromium.launchPersistentContext(PROFILE_DIR, {
  channel: 'chrome',          // use real installed Google Chrome
  headless: false,
  args: [
    '--disable-blink-features=AutomationControlled',
    '--no-sandbox',
  ],
});

// Hide navigator.webdriver — this is what triggers Google's "browser not supported"
await ctx.addInitScript(() => {
  Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
});

const page = await ctx.newPage();

console.log('\n🌙  Luna Session Setup\n');
console.log('A browser window is opening. Sign into Google with the Luna bot account.');
console.log('Once you are fully signed in, come back here and press Enter.\n');

await page.goto('https://accounts.google.com', { waitUntil: 'domcontentloaded' });

// Wait for user to confirm they have signed in
const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
await new Promise(resolve => rl.question('Press Enter once you are signed into Google... ', () => {
  rl.close();
  resolve();
}));

// Save cookies + localStorage
await ctx.storageState({ path: SESSION_FILE });
console.log(`\n✅  Session saved to ${SESSION_FILE}`);
console.log('Luna will now skip Google login on every run.\n');

await ctx.close();
process.exit(0);
