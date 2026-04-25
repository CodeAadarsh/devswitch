'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

function _defaultConfigPath() {
  return path.join(os.homedir(), '.docker', 'config.json');
}

function defaultPaths() {
  return { dockerConfig: _defaultConfigPath() };
}

async function apply({ auths }, paths = defaultPaths()) {
  let config = {};
  if (fs.existsSync(paths.dockerConfig)) {
    config = JSON.parse(fs.readFileSync(paths.dockerConfig, 'utf8'));
  }
  config.auths = auths || {};
  fs.mkdirSync(path.dirname(paths.dockerConfig), { recursive: true });
  fs.writeFileSync(paths.dockerConfig, JSON.stringify(config, null, 2), 'utf8');
}

async function remove(paths = defaultPaths()) {
  if (!fs.existsSync(paths.dockerConfig)) return;
  const config = JSON.parse(fs.readFileSync(paths.dockerConfig, 'utf8'));
  config.auths = {};
  fs.writeFileSync(paths.dockerConfig, JSON.stringify(config, null, 2), 'utf8');
}

async function diff({ auths }, paths = defaultPaths()) {
  const current = fs.existsSync(paths.dockerConfig)
    ? JSON.parse(fs.readFileSync(paths.dockerConfig, 'utf8'))
    : null;
  const currentRegistries = current?.auths ? Object.keys(current.auths) : [];
  const nextRegistries    = auths ? Object.keys(auths) : [];
  return {
    service: 'docker',
    current: currentRegistries.length ? currentRegistries.join(', ') : '(no auths)',
    next:    nextRegistries.length    ? nextRegistries.join(', ')    : '(no auths)',
  };
}

module.exports = { apply, remove, diff };
