'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const backupStore = require('../../src/storage/backupStore');

let tmpDir;

beforeEach(() => {
  tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), 'devswitch-backup-'));
});

afterEach(() => {
  fs.rmSync(tmpDir, { recursive: true, force: true });
});

describe('backupStore', () => {
  function store() {
    return backupStore(path.join(tmpDir, 'backups'));
  }

  function writeFile(rel, content) {
    const full = path.join(tmpDir, rel);
    fs.mkdirSync(path.dirname(full), { recursive: true });
    fs.writeFileSync(full, content, 'utf8');
    return full;
  }

  test('snapshot returns a string id', () => {
    const s = store();
    const id = s.snapshot({ gitconfig: path.join(tmpDir, 'nonexistent.txt') });
    expect(typeof id).toBe('string');
    expect(id.length).toBeGreaterThan(0);
  });

  test('snapshot records file content', () => {
    const s = store();
    const file = writeFile('gitconfig', '[user]\n  name = Test\n');
    const id = s.snapshot({ gitconfig: file });
    const backupFile = path.join(tmpDir, 'backups', `${id}.json`);
    const record = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
    expect(record.files.gitconfig.content).toContain('[user]');
  });

  test('snapshot records null for files that do not exist', () => {
    const s = store();
    const id = s.snapshot({ missing: path.join(tmpDir, 'does-not-exist.json') });
    const backupFile = path.join(tmpDir, 'backups', `${id}.json`);
    const record = JSON.parse(fs.readFileSync(backupFile, 'utf8'));
    expect(record.files.missing.content).toBeNull();
  });

  test('restore writes file contents back', () => {
    const s = store();
    const file = writeFile('gitconfig', 'original content');
    const id = s.snapshot({ gitconfig: file });

    fs.writeFileSync(file, 'modified content', 'utf8');
    s.restore(id);
    expect(fs.readFileSync(file, 'utf8')).toBe('original content');
  });

  test('restore removes file if it did not exist at snapshot time', () => {
    const s = store();
    const file = path.join(tmpDir, 'was-not-here.txt');
    const id = s.snapshot({ f: file });

    fs.writeFileSync(file, 'created after snapshot', 'utf8');
    s.restore(id);
    expect(fs.existsSync(file)).toBe(false);
  });

  test('restore throws when backup id does not exist', () => {
    const s = store();
    expect(() => s.restore('nonexistent-id')).toThrow('not found');
  });

  test('list returns backups newest-first', async () => {
    const s = store();
    const id1 = s.snapshot({ f: path.join(tmpDir, 'a.txt') });
    await new Promise(r => setTimeout(r, 10));
    const id2 = s.snapshot({ f: path.join(tmpDir, 'b.txt') });
    const listed = s.list();
    expect(listed[0].id).toBe(id2);
    expect(listed[1].id).toBe(id1);
  });

  test('latest returns the most recent backup id', async () => {
    const s = store();
    s.snapshot({ f: path.join(tmpDir, 'a.txt') });
    await new Promise(r => setTimeout(r, 10));
    const id2 = s.snapshot({ f: path.join(tmpDir, 'b.txt') });
    expect(s.latest()).toBe(id2);
  });

  test('latest returns null when no backups exist', () => {
    const s = store();
    expect(s.latest()).toBeNull();
  });
});
