'use strict';

const configStore = require('../storage/configStore');
const { CONFIG_FILE } = require('../paths');

function status() {
  const store  = configStore(CONFIG_FILE);
  const active = store.getActive();

  if (!active) {
    console.log('No active profile. Run "devswitch use <profile>" to switch.');
    return;
  }

  const profile = store.getProfile(active);
  console.log('');
  console.log(`  Active: ${profile?.displayName || active}  (${active})`);
  if (profile?.git?.userEmail) console.log(`  Git:    ${profile.git.userEmail}`);
  if (profile?.ssh?.host)      console.log(`  SSH:    ${profile.ssh.host}`);
  if (profile?.kube?.context)  console.log(`  Kube:   ${profile.kube.context}`);
  console.log('');
}

module.exports = status;
