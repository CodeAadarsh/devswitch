'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const yaml = require('js-yaml');

function _defaultKubeConfig() {
  return path.join(os.homedir(), '.kube', 'config');
}

function defaultPaths() {
  return { kubeConfig: _defaultKubeConfig() };
}

async function apply({ context }, paths = defaultPaths()) {
  if (!fs.existsSync(paths.kubeConfig)) return;
  const raw  = fs.readFileSync(paths.kubeConfig, 'utf8');
  const cfg  = yaml.load(raw);
  cfg['current-context'] = context;
  fs.writeFileSync(paths.kubeConfig, yaml.dump(cfg), 'utf8');
}

async function diff({ context }, paths = defaultPaths()) {
  if (!fs.existsSync(paths.kubeConfig)) {
    return { service: 'kubernetes', current: '(no kube config)', next: context };
  }
  const cfg = yaml.load(fs.readFileSync(paths.kubeConfig, 'utf8'));
  return {
    service: 'kubernetes',
    current: cfg['current-context'] || '(none)',
    next:    context,
  };
}

module.exports = { apply, diff };
