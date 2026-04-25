'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

const configStore = require('../../src/storage/configStore');

let testCounter = 0;

function makeStore() {
  testCounter++;
  const file = path.join(os.tmpdir(), `devswitch-cfg-${process.pid}-${Date.now()}-${testCounter}.json`);
  return { store: configStore(file), file };
}

afterAll(() => {
  // cleanup any leftover test files
  const dir = os.tmpdir();
  for (const f of fs.readdirSync(dir)) {
    if (f.startsWith(`devswitch-cfg-${process.pid}-`)) {
      fs.rmSync(path.join(dir, f), { force: true });
    }
  }
});

describe('configStore', () => {
  test('returns empty config when file does not exist', () => {
    const { store: s } = makeStore();
    expect(s.getProfiles()).toEqual([]);
    expect(s.getActive()).toBeNull();
  });

  test('addProfile stores a profile', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'work', displayName: 'SAP Work' });
    expect(s.getProfiles()).toHaveLength(1);
    expect(s.getProfile('work').displayName).toBe('SAP Work');
  });

  test('addProfile throws on duplicate name', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'work' });
    expect(() => s.addProfile({ name: 'work' })).toThrow('already exists');
  });

  test('removeProfile deletes a profile and clears active if it was active', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'work' });
    s.setActive('work');
    s.removeProfile('work');
    expect(s.getProfiles()).toHaveLength(0);
    expect(s.getActive()).toBeNull();
  });

  test('removeProfile leaves active unchanged when removing a different profile', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'work' });
    s.addProfile({ name: 'personal' });
    s.setActive('work');
    s.removeProfile('personal');
    expect(s.getActive()).toBe('work');
  });

  test('setActive marks a profile as active', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'personal' });
    s.setActive('personal');
    expect(s.getActive()).toBe('personal');
  });

  test('setActive throws if profile does not exist', () => {
    const { store: s } = makeStore();
    expect(() => s.setActive('ghost')).toThrow('not found');
  });

  test('setActive(null) clears active', () => {
    const { store: s } = makeStore();
    s.addProfile({ name: 'work' });
    s.setActive('work');
    s.setActive(null);
    expect(s.getActive()).toBeNull();
  });

  test('persists data across separate store instances pointing to same file', () => {
    const { file } = makeStore();
    const s1 = configStore(file);
    s1.addProfile({ name: 'dev' });
    const s2 = configStore(file);
    expect(s2.getProfile('dev')).not.toBeNull();
  });
});
