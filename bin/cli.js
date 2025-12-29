#!/usr/bin/env node

const { spawn } = require('child_process');
const path = require('path');

// Parse command line arguments
const args = process.argv.slice(2);
let port = 33239;
let openBrowser = true;

for (let i = 0; i < args.length; i++) {
  if (args[i] === '--port' || args[i] === '-p') {
    port = parseInt(args[i + 1], 10) || 33239;
    i++;
  } else if (args[i] === '--no-open') {
    openBrowser = false;
  } else if (args[i] === '--help' || args[i] === '-h') {
    console.log(`
MCP Manager - Manage MCP servers for your Claude projects

Usage:
  npx @alecpapierniak/mcp-manager [options]
  mcp-manager [options]

Options:
  -p, --port <port>  Port to run the server on (default: 33239)
  --no-open          Don't automatically open browser
  -h, --help         Show this help message

Examples:
  npx @alecpapierniak/mcp-manager
  npx @alecpapierniak/mcp-manager --port 8080
  mcp-manager --port 3000 --no-open
`);
    process.exit(0);
  }
}

const appDir = path.join(__dirname, '..');
const url = `http://localhost:${port}`;

// Find the next binary - it could be in our node_modules or hoisted
let nextBin;
try {
  // Try to resolve next from our package's perspective
  const nextPkgPath = require.resolve('next/package.json', { paths: [appDir] });
  nextBin = path.join(path.dirname(nextPkgPath), 'dist', 'bin', 'next');
} catch {
  console.error('Error: Could not find Next.js. Make sure dependencies are installed.');
  process.exit(1);
}

console.log(`
┌─────────────────────────────────────────┐
│                                         │
│   MCP Manager                           │
│   Manage MCP servers for Claude         │
│                                         │
│   Starting server on ${url.padEnd(16)} │
│                                         │
└─────────────────────────────────────────┘
`);

// Start the Next.js production server
const serverProcess = spawn('node', [
  nextBin,
  'start',
  '-p',
  port.toString()
], {
  cwd: appDir,
  stdio: 'inherit',
  env: { ...process.env, NODE_ENV: 'production' }
});

// Open browser after a short delay to let server start
if (openBrowser) {
  setTimeout(() => {
    const openCommand = process.platform === 'darwin'
      ? 'open'
      : process.platform === 'win32'
        ? 'start'
        : 'xdg-open';

    spawn(openCommand, [url], {
      stdio: 'ignore',
      detached: true,
      shell: process.platform === 'win32'
    }).unref();
  }, 1500);
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log('\nShutting down MCP Manager...');
  serverProcess.kill('SIGINT');
  process.exit(0);
});

process.on('SIGTERM', () => {
  serverProcess.kill('SIGTERM');
  process.exit(0);
});

serverProcess.on('error', (err) => {
  console.error('Failed to start server:', err.message);
  process.exit(1);
});

serverProcess.on('exit', (code) => {
  process.exit(code || 0);
});
