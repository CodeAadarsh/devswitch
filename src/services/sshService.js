'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

function defaultPaths() {
  return {
    sshConfig: path.join(os.homedir(), '.ssh', 'config'),
  };
}

const START = (name) => `# devswitch:${name}`;
const END   = (name) => `# /devswitch:${name}`;

function _buildBlock(profile) {
  const lines = [
    `Host ${profile.host}`,
    `  HostName github.com`,
    `  User git`,
    `  IdentityFile ${profile.identityFile}`,
  ];
  if (profile.addKeysToAgent) lines.push(`  AddKeysToAgent yes`);
  return lines.join('\n');
}

function _removeBlock(content, name) {
  const start = content.indexOf(START(name));
  const end   = content.indexOf(END(name));
  if (start === -1 || end === -1) return content;
  return (content.slice(0, start) + content.slice(end + END(name).length + 1)).replace(/\n{3,}/g, '\n\n');
}

async function apply(profile, paths = defaultPaths()) {
  let content = fs.existsSync(paths.sshConfig)
    ? fs.readFileSync(paths.sshConfig, 'utf8')
    : '';

  content = _removeBlock(content, profile.name);
  const block = `${START(profile.name)}\n${_buildBlock(profile)}\n${END(profile.name)}\n`;
  content = content.trimEnd() + '\n\n' + block;

  fs.mkdirSync(path.dirname(paths.sshConfig), { recursive: true });
  fs.writeFileSync(paths.sshConfig, content, 'utf8');
}

async function remove(profileName, paths = defaultPaths()) {
  if (!fs.existsSync(paths.sshConfig)) return;
  let content = fs.readFileSync(paths.sshConfig, 'utf8');
  content = _removeBlock(content, profileName);
  fs.writeFileSync(paths.sshConfig, content, 'utf8');
}

async function diff(profile, paths = defaultPaths()) {
  const content = fs.existsSync(paths.sshConfig) ? fs.readFileSync(paths.sshConfig, 'utf8') : '';
  const hasBlock = content.includes(START(profile.name));
  return {
    service: 'ssh',
    current: hasBlock ? 'Block present' : '(not configured)',
    next: _buildBlock(profile),
  };
}

module.exports = { apply, remove, diff };
