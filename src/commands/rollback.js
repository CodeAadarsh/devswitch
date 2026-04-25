'use strict';

const backupStore = require('../storage/backupStore');
const { BACKUPS_DIR } = require('../paths');
const os   = require('os');
const path = require('path');
const fs   = require('fs');

function rollback() {
  const backups = backupStore(BACKUPS_DIR);
  const id      = backups.latest();

  if (!id) {
    console.error('No backups found. Nothing to roll back.');
    process.exit(1);
  }

  backups.restore(id);
  console.log(`✓ Rolled back to backup: ${id}`);
}

module.exports = rollback;
