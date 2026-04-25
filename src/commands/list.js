'use strict';

const configStore = require('../storage/configStore');
const { CONFIG_FILE } = require('../paths');

function list() {
  const store    = configStore(CONFIG_FILE);
  const profiles = store.getProfiles();
  const active   = store.getActive();

  if (profiles.length === 0) {
    console.log('No profiles configured. Run "devswitch add" to create one.');
    return;
  }

  console.log('');
  for (const p of profiles) {
    const marker = p.name === active ? '●' : '○';
    const label  = p.displayName ? `${p.name}  (${p.displayName})` : p.name;
    console.log(`  ${marker}  ${label}`);
  }
  console.log('');
}

module.exports = list;
