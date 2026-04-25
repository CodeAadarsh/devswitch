#!/usr/bin/env node
'use strict';

const { Command } = require('commander');
const pkg = require('../package.json');

const program = new Command();

program
  .name('devswitch')
  .description('Atomically switch developer identity across Git, SSH, Vercel, Docker, Kubernetes, and browser')
  .version(pkg.version);

program
  .command('add')
  .description('Add a new identity profile (interactive wizard)')
  .action(require('./commands/add'));

program
  .command('use <profile>')
  .description('Switch to a profile (atomically applies all services)')
  .action(require('./commands/use'));

program
  .command('list')
  .description('List all profiles')
  .action(require('./commands/list'));

program
  .command('status')
  .description('Show currently active profile')
  .action(require('./commands/status'));

program
  .command('rollback')
  .description('Restore the previous backup snapshot')
  .action(require('./commands/rollback'));

program
  .command('test-switch <profile>')
  .description('Dry-run: show what would change without applying anything')
  .action(require('./commands/test-switch'));

program.parse(process.argv);
