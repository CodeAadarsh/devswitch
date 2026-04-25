'use strict';

const configStore    = require('../storage/configStore');
const keychain       = require('../storage/keychain');
const gitService     = require('../services/gitService');
const sshService     = require('../services/sshService');
const vercelService  = require('../services/vercelService');
const dockerService  = require('../services/dockerService');
const kubeService    = require('../services/kubeService');
const browserService = require('../services/browserService');
const { CONFIG_FILE } = require('../paths');

async function testSwitch(profileName) {
  const store   = configStore(CONFIG_FILE);
  const profile = store.getProfile(profileName);

  if (!profile) {
    console.error(`✗ Profile "${profileName}" not found.`);
    process.exit(1);
  }

  const vercelToken = await keychain.retrieve(profileName, 'vercel');
  const dockerAuths = profile.docker?.auths || {};

  const diffs = await Promise.all([
    gitService.diff(profile.git || {}),
    sshService.diff(profile.ssh || {}),
    vercelService.diff({ token: vercelToken || '', teamId: profile.vercel?.teamId || '' }),
    dockerService.diff({ auths: dockerAuths }),
    kubeService.diff({ context: profile.kube?.context || '' }),
    Promise.resolve(browserService.diff(profile.browser || {})),
  ]);

  console.log('');
  console.log(`  Dry-run switch to "${profile.displayName || profileName}" (no changes applied)`);
  console.log('  ' + '─'.repeat(52));

  for (const d of diffs) {
    console.log(`  [${d.service}]`);
    console.log(`    current: ${d.current}`);
    console.log(`    next:    ${d.next}`);
    console.log('');
  }
}

module.exports = testSwitch;
