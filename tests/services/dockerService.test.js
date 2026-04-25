'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const { apply, remove, diff } = require('../../src/services/dockerService');

let tmpDir;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-docker-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

function makePaths() {
  return { dockerConfig: path.join(tmpDir, 'config.json') };
}

const workAuths = {
  'https://index.docker.io/v1/': { auth: 'dXNlcjpwYXNz' },
  'registry.sap.com': { auth: 'c2FwOnNlY3JldA==' },
};

describe('dockerService', () => {
  test('apply writes auths block to docker config', async () => {
    await apply({ auths: workAuths }, makePaths());
    const written = JSON.parse(fs.readFileSync(makePaths().dockerConfig, 'utf8'));
    expect(written.auths['https://index.docker.io/v1/']).toBeDefined();
    expect(written.auths['registry.sap.com']).toBeDefined();
  });

  test('apply preserves non-auths fields in docker config', async () => {
    const p = makePaths();
    fs.writeFileSync(p.dockerConfig, JSON.stringify({ credsStore: 'osxkeychain', auths: {} }));
    await apply({ auths: workAuths }, p);
    const written = JSON.parse(fs.readFileSync(p.dockerConfig, 'utf8'));
    expect(written.credsStore).toBe('osxkeychain');
  });

  test('apply replaces auths on re-apply', async () => {
    const p = makePaths();
    await apply({ auths: workAuths }, p);
    await apply({ auths: { 'registry.personal.com': { auth: 'cGVyc29uYWw=' } } }, p);
    const written = JSON.parse(fs.readFileSync(p.dockerConfig, 'utf8'));
    expect(Object.keys(written.auths)).toEqual(['registry.personal.com']);
  });

  test('remove clears auths block but keeps other fields', async () => {
    const p = makePaths();
    fs.writeFileSync(p.dockerConfig, JSON.stringify({ credsStore: 'osxkeychain', auths: workAuths }));
    await remove(p);
    const written = JSON.parse(fs.readFileSync(p.dockerConfig, 'utf8'));
    expect(Object.keys(written.auths)).toHaveLength(0);
    expect(written.credsStore).toBe('osxkeychain');
  });

  test('remove is a no-op when docker config does not exist', async () => {
    await expect(remove(makePaths())).resolves.toBeUndefined();
  });

  test('diff reports registry names', async () => {
    const result = await diff({ auths: workAuths }, makePaths());
    expect(result.service).toBe('docker');
    expect(result.next).toContain('registry.sap.com');
  });
});
