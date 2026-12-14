import { spawn } from 'node:child_process';
import { existsSync } from 'node:fs';
import { resolve } from 'node:path';

export const runtime = 'nodejs';

const API_HEALTH_URL = 'http://127.0.0.1:8787/health';
const ADMIN_URL = 'http://127.0.0.1:8771';

let launchTask: Promise<void> | null = null;

function isLoopbackRequest(request: Request): boolean {
  try {
    return ['127.0.0.1', 'localhost'].includes(new URL(request.url).hostname);
  } catch {
    return false;
  }
}

async function isUp(url: string): Promise<boolean> {
  try {
    const response = await fetch(url, {
      signal: AbortSignal.timeout(1000),
      cache: 'no-store',
    });
    return response.ok;
  } catch {
    return false;
  }
}

async function waitForUrl(url: string, timeoutMs: number): Promise<void> {
  const deadline = Date.now() + timeoutMs;
  while (Date.now() < deadline) {
    if (await isUp(url)) return;
    await new Promise((resolveDelay) => setTimeout(resolveDelay, 250));
  }
  throw new Error(`Timed out waiting for ${url}`);
}

function startDetached(command: string, args: string[], cwd: string) {
  const child = spawn(command, args, {
    cwd,
    detached: true,
    stdio: 'ignore',
  });
  child.unref();
}

/** Check whether the local API and Web Admin servers are running. */
export async function GET(request: Request) {
  if (!isLoopbackRequest(request)) {
    return Response.json(
      { error: 'Web Admin launcher is configured for local demo only.' },
      { status: 403 },
    );
  }
  const root = process.cwd();
  const setupReady = existsSync(
    resolve(root, 'work/sfa-backend-uxui/node_modules/vite/bin/vite.js'),
  );
  const [apiRunning, adminRunning] = await Promise.all([
    isUp(API_HEALTH_URL),
    isUp(ADMIN_URL),
  ]);
  return Response.json(
    {
      apiRunning,
      adminRunning,
      setupReady,
      url: ADMIN_URL,
    },
    { headers: { 'Cache-Control': 'no-store' } },
  );
}

/** Start the local API and Web Admin dev server if needed, then return its URL. */
export async function POST(request: Request) {
  if (!isLoopbackRequest(request)) {
    return Response.json(
      { error: 'Web Admin launcher is configured for local demo only.' },
      { status: 403 },
    );
  }
  const root = process.cwd();
  const adminDir = resolve(root, 'work/sfa-backend-uxui');
  const viteBin = resolve(adminDir, 'node_modules/vite/bin/vite.js');
  const apiScript = resolve(root, 'scripts/local-prototype/server.mjs');
  if (!existsSync(viteBin)) {
    return Response.json(
      { error: 'Web Admin is not set up yet. Run npm run setup:admin first.' },
      { status: 400 },
    );
  }
  if (!existsSync(apiScript)) {
    return Response.json(
      { error: 'Local API script was not found.' },
      { status: 500 },
    );
  }

  if (!launchTask) {
    launchTask = (async () => {
      if (!(await isUp(API_HEALTH_URL))) {
        startDetached(process.execPath, [apiScript], root);
        await waitForUrl(API_HEALTH_URL, 10000);
      }
      if (!(await isUp(ADMIN_URL))) {
        startDetached(
          process.execPath,
          [viteBin, '--host', '127.0.0.1', '--port', '8771', '--strictPort'],
          adminDir,
        );
        await waitForUrl(ADMIN_URL, 15000);
      }
    })().finally(() => {
      launchTask = null;
    });
  }

  try {
    await launchTask;
    return Response.json(
      { ok: true, url: ADMIN_URL },
      { headers: { 'Cache-Control': 'no-store' } },
    );
  } catch (error) {
    return Response.json(
      {
        error:
          error instanceof Error
            ? error.message
            : 'Could not start Web Admin. Try running npm run dev:prototype.',
      },
      { status: 500 },
    );
  }
}
