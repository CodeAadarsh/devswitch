'use strict';

// keytar is a native module — mock it in tests, real in production
let keytarInstance;
try {
  keytarInstance = require('keytar');
} catch {
  keytarInstance = null;
}

const SERVICE = 'devswitch';

async function store(profileName, service, token) {
  if (!keytarInstance) throw new Error('keytar not available — cannot store secrets');
  await keytarInstance.setPassword(SERVICE, `${profileName}.${service}.token`, token);
}

async function retrieve(profileName, service) {
  if (!keytarInstance) return null;
  return keytarInstance.getPassword(SERVICE, `${profileName}.${service}.token`);
}

async function removeAll(profileName) {
  if (!keytarInstance) return;
  const all = await keytarInstance.findCredentials(SERVICE);
  for (const cred of all) {
    if (cred.account.startsWith(`${profileName}.`)) {
      await keytarInstance.deletePassword(SERVICE, cred.account);
    }
  }
}

module.exports = { store, retrieve, removeAll };
