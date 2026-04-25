'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const { apply, remove, diff } = require('../../src/services/vercelService');

let tmpDir;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-vercel-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

function makePaths() {
  return { authFile: path.join(tmpDir, 'auth.json') };
}

describe('vercelService', () => {
  test('apply writes token to auth file', async () => {
    await apply({ token: 'tok_abc', teamId: '' }, makePaths());
    const written = JSON.parse(fs.readFileSync(makePaths().authFile, 'utf8'));
    expect(written.token).toBe('tok_abc');
  });

  test('apply writes teamId as currentTeam when provided', async () => {
    await apply({ token: 'tok_abc', teamId: 'team_xyz' }, makePaths());
    const written = JSON.parse(fs.readFileSync(makePaths().authFile, 'utf8'));
    expect(written.currentTeam).toBe('team_xyz');
  });

  test('apply omits currentTeam when teamId is empty', async () => {
    await apply({ token: 'tok_abc', teamId: '' }, makePaths());
    const written = JSON.parse(fs.readFileSync(makePaths().authFile, 'utf8'));
    expect(written.currentTeam).toBeUndefined();
  });

  test('apply overwrites existing auth file', async () => {
    const p = makePaths();
    await apply({ token: 'old_tok', teamId: '' }, p);
    await apply({ token: 'new_tok', teamId: '' }, p);
    const written = JSON.parse(fs.readFileSync(p.authFile, 'utf8'));
    expect(written.token).toBe('new_tok');
  });

  test('remove deletes the auth file', async () => {
    const p = makePaths();
    await apply({ token: 'tok', teamId: '' }, p);
    await remove(p);
    expect(fs.existsSync(p.authFile)).toBe(false);
  });

  test('remove is a no-op when auth file does not exist', async () => {
    await expect(remove(makePaths())).resolves.toBeUndefined();
  });

  test('diff returns service name and masked token info', async () => {
    const result = await diff({ token: 'tok', teamId: 'team_x' }, makePaths());
    expect(result.service).toBe('vercel');
    expect(result.next).toContain('team_x');
  });
});
