'use strict';

const { createPromptModule } = require('inquirer');
const prompt = createPromptModule();
const configStore = require('../storage/configStore');
const keychain    = require('../storage/keychain');
const { CONFIG_FILE } = require('../paths');

async function add() {
  console.log('\n  DevSwitch — Add Profile\n');

  const base = await prompt([
    {
      type: 'input', name: 'name', message: 'Profile name (no spaces, e.g. "work"):',
      validate: v => /^[a-z0-9_-]+$/.test(v) || 'Use lowercase letters, numbers, hyphens, underscores only',
    },
    { type: 'input', name: 'displayName', message: 'Display name (e.g. "SAP Work"):', default: (a) => a.name },
  ]);

  console.log('\n  ── Git ──');
  const gitAnswers = await prompt([
    { type: 'input', name: 'gitUserName',  message: 'Git user.name:' },
    { type: 'input', name: 'gitUserEmail', message: 'Git user.email:' },
    { type: 'input', name: 'gitDirsRaw',   message: 'Git directories (comma-separated, e.g. ~/work/,~/clients/):', default: '' },
  ]);

  console.log('\n  ── SSH ──');
  const sshAnswers = await prompt([
    { type: 'input', name: 'sshHost',    message: 'SSH Host alias:', default: `github-${base.name}` },
    { type: 'input', name: 'sshKeyFile', message: 'SSH IdentityFile path (e.g. ~/.ssh/id_ed25519_work):' },
  ]);

  console.log('\n  ── Vercel ──');
  const vercelSetup = await prompt([
    { type: 'confirm', name: 'hasVercel', message: 'Configure Vercel?', default: false },
  ]);
  let vercelToken = '';
  let vercelTeamId = '';
  if (vercelSetup.hasVercel) {
    const vercelAnswers = await prompt([
      { type: 'password', name: 'vercelToken',  message: 'Vercel token (stored in OS keychain):', mask: '*' },
      { type: 'input',    name: 'vercelTeamId', message: 'Vercel team ID (leave blank for personal):', default: '' },
    ]);
    vercelToken  = vercelAnswers.vercelToken;
    vercelTeamId = vercelAnswers.vercelTeamId;
  }

  console.log('\n  ── Docker ──');
  const dockerSetup = await prompt([
    { type: 'confirm', name: 'hasDocker', message: 'Configure Docker registry auths?', default: false },
  ]);
  const dockerAuths = {};
  if (dockerSetup.hasDocker) {
    let adding = true;
    while (adding) {
      const { registry, auth } = await prompt([
        { type: 'input',    name: 'registry', message: 'Registry URL (e.g. https://index.docker.io/v1/):' },
        { type: 'password', name: 'auth',     message: 'Auth token:', mask: '*' },
      ]);
      dockerAuths[registry] = { auth };
      const { more } = await prompt([
        { type: 'confirm', name: 'more', message: 'Add another registry?', default: false },
      ]);
      adding = more;
    }
  }

  console.log('\n  ── Kubernetes ──');
  const kubeSetup = await prompt([
    { type: 'confirm', name: 'hasKube', message: 'Configure Kubernetes context?', default: false },
  ]);
  let kubeContext = '';
  if (kubeSetup.hasKube) {
    const { context } = await prompt([
      { type: 'input', name: 'context', message: 'kubectl context name:' },
    ]);
    kubeContext = context;
  }

  console.log('\n  ── Browser ──');
  const browserSetup = await prompt([
    { type: 'confirm', name: 'hasBrowser', message: 'Configure Chrome profile?', default: false },
  ]);
  let chromeProfile = '';
  if (browserSetup.hasBrowser) {
    const { chrome } = await prompt([
      { type: 'input', name: 'chrome', message: 'Chrome --profile-directory value (e.g. "Profile Work"):' },
    ]);
    chromeProfile = chrome;
  }

  const gitDirs = gitAnswers.gitDirsRaw
    ? gitAnswers.gitDirsRaw.split(',').map(s => s.trim()).filter(Boolean)
    : [];

  const profile = {
    name: base.name,
    displayName: base.displayName,
    git:     { name: base.name, userName: gitAnswers.gitUserName, userEmail: gitAnswers.gitUserEmail, gitDirs },
    ssh:     { name: base.name, host: sshAnswers.sshHost, identityFile: sshAnswers.sshKeyFile },
    vercel:  { teamId: vercelTeamId },
    docker:  { auths: dockerAuths },
    kube:    { context: kubeContext },
    browser: { chrome: chromeProfile },
  };

  const store = configStore(CONFIG_FILE);
  store.addProfile(profile);

  if (vercelSetup.hasVercel && vercelToken) {
    await keychain.store(base.name, 'vercel', vercelToken);
  }

  console.log(`\n  ✓ Profile "${base.name}" saved.\n  Run "devswitch use ${base.name}" to switch.\n`);
}

module.exports = add;
