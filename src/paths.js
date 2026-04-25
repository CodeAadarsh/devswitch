'use strict';

const path = require('path');
const os   = require('os');

const DEVSWITCH_DIR  = path.join(os.homedir(), '.devswitch');
const CONFIG_FILE    = path.join(DEVSWITCH_DIR, 'config.json');
const BACKUPS_DIR    = path.join(DEVSWITCH_DIR, 'backups');

module.exports = { DEVSWITCH_DIR, CONFIG_FILE, BACKUPS_DIR };
