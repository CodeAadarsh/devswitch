'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const { apply, remove, diff } = require('../../src/services/sshService');

let tmpDir;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-ssh-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

function makePaths() {
  return { sshConfig: path.join(tmpDir, 'ssh_config') };
}

const workProfile = {
  name: 'work',
  host: 'github-work',
  identityFile: '~/.ssh/id_ed25519_work',
};

const personalProfile = {
  name: 'personal',
  host: 'github-personal',
  identityFile: '~/.ssh/id_ed25519_personal',
};

describe('sshService', () => {
  test('apply writes a Host block to ssh config', async () => {
    await apply(workProfile, makePaths());
    const content = fs.readFileSync(makePaths().sshConfig, 'utf8');
    expect(content).toContain('Host github-work');
    expect(content).toContain('IdentityFile ~/.ssh/id_ed25519_work');
  });

  test('apply wraps block in devswitch markers', async () => {
    await apply(workProfile, makePaths());
    const content = fs.readFileSync(makePaths().sshConfig, 'utf8');
    expect(content).toContain('# devswitch:work');
    expect(content).toContain('# /devswitch:work');
  });

  test('apply on already-configured profile replaces block (no duplicate)', async () => {
    const p = makePaths();
    await apply(workProfile, p);
    await apply(workProfile, p);
    const content = fs.readFileSync(p.sshConfig, 'utf8');
    const count = (content.match(/Host github-work/g) || []).length;
    expect(count).toBe(1);
  });

  test('apply preserves other profiles already in ssh config', async () => {
    const p = makePaths();
    await apply(workProfile, p);
    await apply(personalProfile, p);
    const content = fs.readFileSync(p.sshConfig, 'utf8');
    expect(content).toContain('Host github-work');
    expect(content).toContain('Host github-personal');
  });

  test('remove strips the devswitch block for the profile', async () => {
    const p = makePaths();
    await apply(workProfile, p);
    await remove('work', p);
    const content = fs.readFileSync(p.sshConfig, 'utf8');
    expect(content).not.toContain('Host github-work');
  });

  test('remove leaves other profile blocks untouched', async () => {
    const p = makePaths();
    await apply(workProfile, p);
    await apply(personalProfile, p);
    await remove('work', p);
    const content = fs.readFileSync(p.sshConfig, 'utf8');
    expect(content).not.toContain('Host github-work');
    expect(content).toContain('Host github-personal');
  });

  test('remove on non-existent ssh config file is a no-op', async () => {
    await expect(remove('work', makePaths())).resolves.toBeUndefined();
  });

  test('diff returns service name and next block', async () => {
    const result = await diff(workProfile, makePaths());
    expect(result.service).toBe('ssh');
    expect(result.next).toContain('github-work');
  });
});
