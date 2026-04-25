'use strict';

const { spawn } = require('child_process');

function launch({ chrome } = {}) {
  if (!chrome) return;

  const args = [`--profile-directory=${chrome}`];
  let bin, spawnArgs;

  if (process.platform === 'darwin') {
    bin = 'open';
    spawnArgs = ['-a', 'Google Chrome', '--args', ...args];
  } else if (process.platform === 'win32') {
    bin = 'start';
    spawnArgs = ['chrome', ...args];
  } else {
    bin = 'google-chrome';
    spawnArgs = args;
  }

  spawn(bin, spawnArgs, { detached: true, stdio: 'ignore' }).unref();
}

function diff({ chrome } = {}) {
  return {
    service: 'browser',
    current: '(current session)',
    next:    chrome ? `Chrome profile: ${chrome}` : '(none configured)',
  };
}

module.exports = { launch, diff };
