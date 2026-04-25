'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const yaml = require('js-yaml');

const { apply, diff } = require('../../src/services/kubeService');

let tmpDir;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-kube-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

function makePaths() {
  return { kubeConfig: path.join(tmpDir, 'config') };
}

const sampleKubeConfig = {
  apiVersion: 'v1',
  kind: 'Config',
  'current-context': 'personal-context',
  clusters: [{ name: 'work-cluster', cluster: { server: 'https://k8s.sap.com' } }],
  contexts: [
    { name: 'work-context', context: { cluster: 'work-cluster', user: 'work-user' } },
    { name: 'personal-context', context: { cluster: 'personal-cluster', user: 'personal-user' } },
  ],
  users: [{ name: 'work-user' }],
};

describe('kubeService', () => {
  test('apply switches current-context', async () => {
    const p = makePaths();
    fs.writeFileSync(p.kubeConfig, yaml.dump(sampleKubeConfig));
    await apply({ context: 'work-context' }, p);
    const cfg = yaml.load(fs.readFileSync(p.kubeConfig, 'utf8'));
    expect(cfg['current-context']).toBe('work-context');
  });

  test('apply preserves all clusters and contexts', async () => {
    const p = makePaths();
    fs.writeFileSync(p.kubeConfig, yaml.dump(sampleKubeConfig));
    await apply({ context: 'work-context' }, p);
    const cfg = yaml.load(fs.readFileSync(p.kubeConfig, 'utf8'));
    expect(cfg.clusters).toHaveLength(1);
    expect(cfg.contexts).toHaveLength(2);
  });

  test('apply is a no-op when kube config file does not exist', async () => {
    await expect(apply({ context: 'work-context' }, makePaths())).resolves.toBeUndefined();
  });

  test('diff shows current and next context', async () => {
    const p = makePaths();
    fs.writeFileSync(p.kubeConfig, yaml.dump(sampleKubeConfig));
    const result = await diff({ context: 'work-context' }, p);
    expect(result.service).toBe('kubernetes');
    expect(result.current).toBe('personal-context');
    expect(result.next).toBe('work-context');
  });

  test('diff reports no kube config message when file absent', async () => {
    const result = await diff({ context: 'work-context' }, makePaths());
    expect(result.current).toContain('no kube config');
  });
});
