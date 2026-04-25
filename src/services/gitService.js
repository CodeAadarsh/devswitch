'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const ini  = require('ini');

function defaultPaths() {
  return {
    globalConfig:  path.join(os.homedir(), '.gitconfig'),
    profileConfig: (name) => path.join(os.homedir(), `.gitconfig-${name}`),
  };
}

async function apply(profile, paths = defaultPaths()) {
  const profileFile = paths.profileConfig(profile.name);

  // Write the per-profile gitconfig
  const profileIni = { user: { name: profile.userName, email: profile.userEmail } };
  if (profile.signingKey) profileIni.user.signingkey = profile.signingKey;
  fs.mkdirSync(path.dirname(profileFile), { recursive: true });
  fs.writeFileSync(profileFile, ini.stringify(profileIni), 'utf8');

  // Update the global gitconfig includeIf blocks
  let globalContent = fs.existsSync(paths.globalConfig)
    ? fs.readFileSync(paths.globalConfig, 'utf8')
    : '';

  // Remove any existing devswitch-managed block for this profile
  globalContent = _removeBlock(globalContent, profile.name);

  // Append the new includeIf block for each configured gitDir
  const dirs = profile.gitDirs || [];
  if (dirs.length > 0) {
    const block = dirs
      .map(dir => `[includeIf "gitdir:${dir}"]\n\tpath = ${profileFile}`)
      .join('\n');
    globalContent = globalContent.trimEnd() + `\n\n# devswitch:${profile.name}\n${block}\n# /devswitch:${profile.name}\n`;
  }

  fs.mkdirSync(path.dirname(paths.globalConfig), { recursive: true });
  fs.writeFileSync(paths.globalConfig, globalContent, 'utf8');
}

async function remove(profileName, paths = defaultPaths()) {
  if (fs.existsSync(paths.globalConfig)) {
    let content = fs.readFileSync(paths.globalConfig, 'utf8');
    content = _removeBlock(content, profileName);
    fs.writeFileSync(paths.globalConfig, content, 'utf8');
  }
  const profileFile = paths.profileConfig(profileName);
  if (fs.existsSync(profileFile)) fs.rmSync(profileFile, { force: true });
}

async function diff(profile, paths = defaultPaths()) {
  const profileFile = paths.profileConfig(profile.name);
  const current = fs.existsSync(profileFile)
    ? fs.readFileSync(profileFile, 'utf8')
    : '(not set)';
  return {
    service: 'git',
    profileFile,
    current: current.trim(),
    next: ini.stringify({ user: { name: profile.userName, email: profile.userEmail } }).trim(),
  };
}

function _removeBlock(content, profileName) {
  const startMarker = `# devswitch:${profileName}`;
  const endMarker   = `# /devswitch:${profileName}`;
  const start = content.indexOf(startMarker);
  const end   = content.indexOf(endMarker);
  if (start === -1 || end === -1) return content;
  return (content.slice(0, start) + content.slice(end + endMarker.length + 1)).replace(/\n{3,}/g, '\n\n');
}

module.exports = { apply, remove, diff };
