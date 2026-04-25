'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

function _defaultAuthPath() {
  if (process.platform === 'win32') {
    return path.join(process.env.APPDATA || os.homedir(), 'com.vercel.cli', 'auth.json');
  }
  return path.join(os.homedir(), '.local', 'share', 'com.vercel.cli', 'auth.json');
}

function defaultPaths() {
  return { authFile: _defaultAuthPath() };
}

async function apply({ token, teamId }, paths = defaultPaths()) {
  const payload = { token };
  if (teamId) payload.currentTeam = teamId;
  fs.mkdirSync(path.dirname(paths.authFile), { recursive: true });
  fs.writeFileSync(paths.authFile, JSON.stringify(payload, null, 2), 'utf8');
}

async function remove(paths = defaultPaths()) {
  if (fs.existsSync(paths.authFile)) fs.rmSync(paths.authFile, { force: true });
}

async function diff({ token, teamId }, paths = defaultPaths()) {
  const current = fs.existsSync(paths.authFile)
    ? JSON.parse(fs.readFileSync(paths.authFile, 'utf8'))
    : null;
  return {
    service: 'vercel',
    current: current ? `token: ${current.token ? '***' : '(empty)'}, team: ${current.currentTeam || 'none'}` : '(not configured)',
    next: `token: ***, team: ${teamId || 'none'}`,
  };
}

module.exports = { apply, remove, diff };
