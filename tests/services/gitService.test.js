'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');
const ini  = require('ini');

const { apply, remove, diff } = require('../../src/services/gitService');

let tmpDir;
beforeEach(() => { tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-git-')); });
afterEach(() => { fs.rmSync(tmpDir, { recursive: true, force: true }); });

function makePaths() {
  return {
    globalConfig:  path.join(tmpDir, '.gitconfig'),
    profileConfig: (name) => path.join(tmpDir, `.gitconfig-${name}`),
  };
}

function workProfile() {
  return {
    name: 'work',
    userName: 'Aadarsh Work',
    userEmail: 'aadarsh@sap.com',
    signingKey: '',
    gitDirs: [`${tmpDir}/work/`],
  };
}

describe('gitService', () => {
  test('apply creates per-profile gitconfig with correct user', async () => {
    const p = makePaths();
    await apply(workProfile(), p);
    const content = fs.readFileSync(p.profileConfig('work'), 'utf8');
    const parsed  = ini.parse(content);
    expect(parsed.user.name).toBe('Aadarsh Work');
    expect(parsed.user.email).toBe('aadarsh@sap.com');
  });

  test('apply injects includeIf block in global gitconfig', async () => {
    const p = makePaths();
    await apply(workProfile(), p);
    const globalContent = fs.readFileSync(p.globalConfig, 'utf8');
    expect(globalContent).toContain('[includeIf');
    expect(globalContent).toContain(`${tmpDir}/work/`);
    expect(globalContent).toContain('# devswitch:work');
  });

  test('apply replaces existing block on re-apply (no duplicate)', async () => {
    const p = makePaths();
    await apply(workProfile(), p);
    await apply(workProfile(), p);
    const globalContent = fs.readFileSync(p.globalConfig, 'utf8');
    const count = (globalContent.match(/# devswitch:work/g) || []).length;
    expect(count).toBe(1);
  });

  test('apply preserves existing non-devswitch content in global gitconfig', async () => {
    const p = makePaths();
    fs.writeFileSync(p.globalConfig, '[core]\n\tautocrlf = false\n', 'utf8');
    await apply(workProfile(), p);
    const globalContent = fs.readFileSync(p.globalConfig, 'utf8');
    expect(globalContent).toContain('[core]');
    expect(globalContent).toContain('autocrlf');
  });

  test('remove deletes profile gitconfig and strips block from global', async () => {
    const p = makePaths();
    await apply(workProfile(), p);
    await remove('work', p);
    expect(fs.existsSync(p.profileConfig('work'))).toBe(false);
    const globalContent = fs.readFileSync(p.globalConfig, 'utf8');
    expect(globalContent).not.toContain('# devswitch:work');
  });

  test('diff returns service name and next email', async () => {
    const result = await diff(workProfile(), makePaths());
    expect(result.service).toBe('git');
    expect(result.next).toContain('aadarsh@sap.com');
  });
});
