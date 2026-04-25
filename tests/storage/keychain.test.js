'use strict';

jest.mock('keytar', () => ({
  setPassword:      jest.fn().mockResolvedValue(undefined),
  getPassword:      jest.fn().mockResolvedValue('mock-token'),
  deletePassword:   jest.fn().mockResolvedValue(true),
  findCredentials:  jest.fn().mockResolvedValue([
    { account: 'work.vercel.token',  password: 'tok-work' },
    { account: 'work.docker.token',  password: 'docker-work' },
    { account: 'personal.vercel.token', password: 'tok-personal' },
  ]),
}), { virtual: true });

const keytar   = require('keytar');
const keychain = require('../../src/storage/keychain');

describe('keychain', () => {
  test('store calls keytar.setPassword with correct key format', async () => {
    await keychain.store('work', 'vercel', 'my-token');
    expect(keytar.setPassword).toHaveBeenCalledWith(
      'devswitch', 'work.vercel.token', 'my-token'
    );
  });

  test('retrieve calls keytar.getPassword with correct key format', async () => {
    const token = await keychain.retrieve('work', 'vercel');
    expect(keytar.getPassword).toHaveBeenCalledWith('devswitch', 'work.vercel.token');
    expect(token).toBe('mock-token');
  });

  test('removeAll deletes only keys belonging to the profile', async () => {
    await keychain.removeAll('work');
    expect(keytar.deletePassword).toHaveBeenCalledWith('devswitch', 'work.vercel.token');
    expect(keytar.deletePassword).toHaveBeenCalledWith('devswitch', 'work.docker.token');
    expect(keytar.deletePassword).not.toHaveBeenCalledWith('devswitch', 'personal.vercel.token');
  });
});
