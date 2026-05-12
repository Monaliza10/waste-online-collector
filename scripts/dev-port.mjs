import net from "node:net";
import { spawn } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import { setTimeout as delay } from "node:timers/promises";

const HOST = "localhost";
const START_PORT = Number(process.env.PORT || 3000);
const MAX_ATTEMPTS = 20;
const STOP_WAIT_MS = 5000;
const QUIET = process.argv.includes("--quiet");
const FORCE_RESTART = process.argv.includes("--fresh");
const DEV_LOCK_PATH = path.join(process.cwd(), ".next", "dev", "lock");
const NEXT_BIN_PATH = path.join(process.cwd(), "node_modules", "next", "dist", "bin", "next");

function isPortFree(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once("error", () => {
      resolve(false);
    });

    server.once("listening", () => {
      server.close(() => resolve(true));
    });

    server.listen(port, HOST);
  });
}

function isProcessAlive(pid) {
  if (!Number.isInteger(pid) || pid <= 0) return false;
  try {
    process.kill(pid, 0);
    return true;
  } catch {
    return false;
  }
}

function readDevLock() {
  if (!fs.existsSync(DEV_LOCK_PATH)) return null;

  try {
    const raw = fs.readFileSync(DEV_LOCK_PATH, "utf8");
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

function ensureLockIsUsable() {
  const lock = readDevLock();
  if (!lock) return null;

  if (isProcessAlive(lock.pid)) {
    return lock;
  }

  try {
    fs.unlinkSync(DEV_LOCK_PATH);
  } catch {
    // If deletion fails, Next.js will report a startup error with details.
  }

  return null;
}

async function stopProcess(pid) {
  if (!isProcessAlive(pid)) return;

  try {
    process.kill(pid);
  } catch {
    return;
  }

  const deadline = Date.now() + STOP_WAIT_MS;
  while (Date.now() < deadline) {
    if (!isProcessAlive(pid)) return;
    // Poll until the old dev process exits to avoid lock/startup races.
    // eslint-disable-next-line no-await-in-loop
    await delay(120);
  }

  try {
    process.kill(pid, "SIGKILL");
  } catch {
    // Best effort; if this fails, startup below will surface the error.
  }
}

async function findOpenPort(startPort) {
  for (let port = startPort; port < startPort + MAX_ATTEMPTS; port += 1) {
    // Prefer the configured port, then move upward until one is free.
    // This prevents EADDRINUSE from crashing startup.
    // eslint-disable-next-line no-await-in-loop
    const free = await isPortFree(port);
    if (free) return port;
  }

  throw new Error(
    `No available port found in range ${startPort}-${startPort + MAX_ATTEMPTS - 1}.`
  );
}

async function main() {
  const activeLock = ensureLockIsUsable();
  if (activeLock) {
    const appUrl =
      activeLock.appUrl ||
      `http://${activeLock.hostname || HOST}:${activeLock.port || START_PORT}`;
    if (!FORCE_RESTART) {
      process.stdout.write(`${appUrl}\n`);
      return;
    }

    process.stdout.write(
      `Next.js dev server already running at ${appUrl} (pid ${activeLock.pid}). Restarting it...\n`
    );

    await stopProcess(activeLock.pid);

    try {
      fs.unlinkSync(DEV_LOCK_PATH);
    } catch {
      // Ignore cleanup errors; Next will provide details if startup still fails.
    }
  }

  const port = await findOpenPort(START_PORT);
  const args = [
    "dev",
    "--hostname",
    HOST,
    "--port",
    String(port),
  ];

  if (!QUIET) {
    process.stdout.write(`Starting Next.js on http://${HOST}:${port}\n`);
  }

  const child = spawn(process.execPath, [NEXT_BIN_PATH, ...args], {
    stdio: QUIET ? ["inherit", "pipe", "pipe"] : "inherit",
    env: process.env,
  });

  if (QUIET) {
    child.stdout.on("data", (chunk) => {
      const text = chunk.toString();
      if (/Compiled in|GET \/ 200|- Network:/.test(text)) return;
      process.stdout.write(text);
    });

    child.stderr.on("data", (chunk) => {
      process.stderr.write(chunk.toString());
    });
  }

  child.on("exit", (code) => {
    process.exit(code ?? 0);
  });
}

main().catch((error) => {
  console.error(error.message || error);
  process.exit(1);
});
