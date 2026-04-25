'use strict';

const os   = require('os');
const path = require('path');

const configStore  = require('../storage/configStore');
const backupStore  = require('../storage/backupStore');
const keychain     = require('../storage/keychain');
const gitService   = require('../services/gitService');
const sshService   = require('../services/sshService');
const vercelService = require('../services/vercelService');
const dockerService = require('../services/dockerService');
const kubeService  = require('../services/kubeService');
const browserService = require('../services/browserService');
const { CONFIG_FILE, BACKUPS_DIR } = require('../paths');

async function use(profileName) {
  const store   = configStore(CONFIG_FILE);
  const profile = store.getProfile(profileName);
  if (!profile) {
    console.error(`✗ Profile "${profileName}" not found. Run "devswitch list" to see available profiles.`);
    process.exit(1);
  }

  const backups = backupStore(BACKUPS_DIR);

  // Snapshot current state before touching anything
  const backupId = backups.snapshot({
    gitconfig:    path.join(os.homedir(), '.gitconfig'),
    sshConfig:    path.join(os.homedir(), '.ssh', 'config'),
    vercelAuth:   path.join(os.homedir(), '.local', 'share', 'com.vercel.cli', 'auth.json'),
    dockerConfig: path.join(os.homedir(), '.docker', 'config.json'),
    kubeConfig:   path.join(os.homedir(), '.kube', 'config'),
  });

  try {
    // Fetch secrets from OS keychain
    const vercelToken = await keychain.retrieve(profileName, 'vercel');
    const dockerAuths = profile.docker?.auths || {};

    // Apply all services in parallel
    await Promise.all([
      gitService.apply(profile.git || {}),
      sshService.apply(profile.ssh || {}),
      vercelService.apply({ token: vercelToken || '', teamId: profile.vercel?.teamId || '' }),
      dockerService.apply({ auths: dockerAuths }),
      kubeService.apply({ context: profile.kube?.context || '' }),
    ]);

    // Launch browser (fire-and-forget)
    browserService.launch(profile.browser || {});

    store.setActive(profileName);
    console.log(`✓ Switched to "${profile.displayName || profileName}"`);

  } catch (err) {
    console.error(`✗ Switch failed: ${err.message}`);
    console.error(`  Rolling back to previous state...`);
    backups.restore(backupId);
    console.error(`  Rolled back successfully.`);
    process.exit(1);
  }
}

module.exports = use;
