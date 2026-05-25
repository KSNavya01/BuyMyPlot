const net = require('net');
const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');

const START_PORT = 3000;
const MAX_ATTEMPTS = 30;
const TS_BUILD_INFO_PATH = path.join(__dirname, '..', 'node_modules', '.cache', 'tsconfig.tsbuildinfo');

function ensureTypeScriptCacheFile() {
  const cacheDir = path.dirname(TS_BUILD_INFO_PATH);

  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }

  if (!fs.existsSync(TS_BUILD_INFO_PATH)) {
    fs.writeFileSync(TS_BUILD_INFO_PATH, '{}');
  }
}

function isPortAvailable(port) {
  return new Promise((resolve) => {
    const server = net.createServer();

    server.once('error', () => {
      resolve(false);
    });

    server.once('listening', () => {
      server.close(() => resolve(true));
    });

    server.listen(port, '0.0.0.0');
  });
}

async function findFreePort(startPort, attempts) {
  for (let i = 0; i < attempts; i += 1) {
    const candidate = startPort + i;
    // eslint-disable-next-line no-await-in-loop
    const free = await isPortAvailable(candidate);
    if (free) {
      return candidate;
    }
  }

  throw new Error(`No free port found in range ${startPort}-${startPort + attempts - 1}`);
}

async function main() {
  try {
    ensureTypeScriptCacheFile();
    const port = await findFreePort(START_PORT, MAX_ATTEMPTS);
    const env = {
      ...process.env,
      PORT: String(port),
      NODE_OPTIONS: '--max-old-space-size=2048',
    };

    console.log(`Starting BuyMyPlot client on port ${port}...`);

    const child = spawn('react-scripts', ['start'], {
      stdio: 'inherit',
      shell: true,
      env,
    });

    child.on('exit', (code) => {
      process.exit(code || 0);
    });
  } catch (error) {
    console.error(error instanceof Error ? error.message : 'Unable to start app');
    process.exit(1);
  }
}

main();
