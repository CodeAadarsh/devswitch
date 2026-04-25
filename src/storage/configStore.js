'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const DEFAULT_DIR  = path.join(os.homedir(), '.devswitch');
const DEFAULT_FILE = path.join(DEFAULT_DIR, 'config.json');

const EMPTY_CONFIG = { version: '1', active: null, profiles: [] };

function configStore(filePath = DEFAULT_FILE) {
  function read() {
    if (!fs.existsSync(filePath)) return { version: '1', active: null, profiles: [] };
    return JSON.parse(fs.readFileSync(filePath, 'utf8'));
  }

  function write(data) {
    fs.mkdirSync(path.dirname(filePath), { recursive: true });
    fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
  }

  function getProfiles() {
    return read().profiles;
  }

  function getProfile(name) {
    return read().profiles.find(p => p.name === name) || null;
  }

  function addProfile(profile) {
    const cfg = read();
    if (cfg.profiles.find(p => p.name === profile.name)) {
      throw new Error(`Profile "${profile.name}" already exists`);
    }
    cfg.profiles.push(profile);
    write(cfg);
  }

  function removeProfile(name) {
    const cfg = read();
    cfg.profiles = cfg.profiles.filter(p => p.name !== name);
    if (cfg.active === name) cfg.active = null;
    write(cfg);
  }

  function getActive() {
    return read().active;
  }

  function setActive(name) {
    const cfg = read();
    if (name !== null && !cfg.profiles.find(p => p.name === name)) {
      throw new Error(`Profile "${name}" not found`);
    }
    cfg.active = name;
    write(cfg);
  }

  function getAll() {
    return read();
  }

  return { getProfiles, getProfile, addProfile, removeProfile, getActive, setActive, getAll };
}

module.exports = configStore;
