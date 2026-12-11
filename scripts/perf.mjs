// npm run perf: build the app, serve dist/ with vite preview, and run Lighthouse
// mobile (its default settings: Moto G Power emulation, simulated slow 4G,
// 4x CPU slowdown, cold cache) against Playwright's Chromium. Lighthouse scores
// move a few points between runs, so it runs three times and judges the median.
// Exits non-zero when the median performance score is under 90 (R24).
import { execFileSync, spawn } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { chromium } from '@playwright/test';

const PORT = 4174;
const URL = `http://localhost:${PORT}/`;
const RUNS = 3;
const MIN_SCORE = 90;

const npx = process.platform === 'win32' ? 'npx.cmd' : 'npx';

execFileSync(process.platform === 'win32' ? 'npm.cmd' : 'npm', ['run', 'build'], {
  stdio: 'inherit',
});

const server = spawn(npx, ['vite', 'preview', '--port', String(PORT), '--strictPort'], {
  stdio: ['ignore', 'pipe', 'inherit'],
  detached: process.platform !== 'win32',
});
// vite prints its local URL once it is listening. Until then, anything answering
// on the port is someone else's server, so it must not be measured.
let serverListening = false;
server.stdout.on('data', (chunk) => {
  process.stdout.write(chunk);
  if (String(chunk).includes(`:${PORT}/`)) serverListening = true;
});
const stopServer = () => {
  if (server.exitCode !== null) return;
  try {
    if (process.platform === 'win32') server.kill();
    else process.kill(-server.pid, 'SIGTERM');
  } catch {
    // Already gone.
  }
};
process.on('exit', stopServer);

const builtPage = readFileSync('dist/index.html', 'utf8');

async function waitForServer() {
  const deadline = Date.now() + 30_000;
  while (Date.now() < deadline) {
    if (server.exitCode !== null) {
      throw new Error(`vite preview exited before it was ready (is port ${PORT} already in use?)`);
    }
    if (serverListening) {
      try {
        const res = await fetch(URL);
        if (res.ok) {
          // Make sure the page answering is this build, not another server on the port.
          if ((await res.text()) === builtPage) return;
          throw new Error(`${URL} is not serving this build's dist/index.html`);
        }
      } catch (err) {
        if (err instanceof Error && err.message.includes('dist/index.html')) throw err;
        // Not up yet.
      }
    }
    await new Promise((r) => setTimeout(r, 250));
  }
  throw new Error(`vite preview did not answer on ${URL} within 30 s`);
}

const median = (xs) => [...xs].sort((a, b) => a - b)[Math.floor(xs.length / 2)];

let exitCode = 1;
const out = mkdtempSync(join(tmpdir(), 'coret-perf-'));
try {
  await waitForServer();
  const chromePath = process.env.CHROME_PATH || chromium.executablePath();
  const scores = [];
  const metrics = [];
  for (let i = 1; i <= RUNS; i++) {
    if (server.exitCode !== null)
      throw new Error('vite preview stopped during the Lighthouse runs');
    const report = join(out, `run-${i}.json`);
    execFileSync(
      npx,
      [
        'lighthouse',
        URL,
        '--only-categories=performance',
        '--output=json',
        `--output-path=${report}`,
        '--quiet',
        '--chrome-flags=--headless=new --no-sandbox',
      ],
      { stdio: 'inherit', env: { ...process.env, CHROME_PATH: chromePath } },
    );
    const lhr = JSON.parse(readFileSync(report, 'utf8'));
    if (i === 1) {
      const c = lhr.configSettings;
      console.log(
        `Settings: ${c.formFactor}, ${c.throttlingMethod} throttling, ` +
          `${c.throttling.cpuSlowdownMultiplier}x CPU, ${c.throttling.rttMs} ms RTT, ` +
          `${c.throttling.throughputKbps} kbps, ${lhr.environment.hostUserAgent.match(/Chrome\/[\d.]+/)?.[0]}`,
      );
    }
    const score = Math.round(lhr.categories.performance.score * 100);
    const a = lhr.audits;
    const m = {
      FCP: a['first-contentful-paint'].displayValue,
      LCP: a['largest-contentful-paint'].displayValue,
      TBT: a['total-blocking-time'].displayValue,
      CLS: a['cumulative-layout-shift'].displayValue,
      SI: a['speed-index'].displayValue,
    };
    scores.push(score);
    metrics.push(m);
    console.log(
      `Run ${i}: performance ${score} (` +
        Object.entries(m)
          .map(([k, v]) => `${k} ${v}`)
          .join(', ') +
        ')',
    );
  }
  const med = median(scores);
  console.log(
    `Lighthouse mobile performance: ${scores.join(', ')}; median ${med} (needs ${MIN_SCORE})`,
  );
  exitCode = med >= MIN_SCORE ? 0 : 1;
  if (exitCode) console.error(`Median score ${med} is under ${MIN_SCORE}.`);
} catch (err) {
  console.error(err instanceof Error ? err.message : err);
} finally {
  stopServer();
  rmSync(out, { recursive: true, force: true });
}
process.exit(exitCode);
