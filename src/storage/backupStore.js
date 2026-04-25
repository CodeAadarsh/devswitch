'use strict';

const fs   = require('fs');
const path = require('path');
const os   = require('os');

function backupStore(backupDir) {
  fs.mkdirSync(backupDir, { recursive: true });

  function _timestamp() {
    const d = new Date();
    const pad = (n, w = 2) => String(n).padStart(w, '0');
    return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}_${pad(d.getHours())}-${pad(d.getMinutes())}-${pad(d.getSeconds())}-${pad(d.getMilliseconds(), 3)}`;
  }

  function snapshot(files) {
    const ts = _timestamp();
    const id = `${ts}-${Math.random().toString(36).slice(2, 7)}`;
    const record = { id, ts, files: {} };

    for (const [key, filePath] of Object.entries(files)) {
      record.files[key] = {
        path: filePath,
        content: fs.existsSync(filePath) ? fs.readFileSync(filePath, 'utf8') : null,
      };
    }

    const backupFile = path.join(backupDir, `${id}.json`);
    fs.writeFileSync(backupFile, JSON.stringify(record, null, 2), 'utf8');
    return id;
  }

  function restore(id) {
    const backupFile = path.join(backupDir, `${id}.json`);
    if (!fs.existsSync(backupFile)) throw new Error(`Backup "${id}" not found`);
    const record = JSON.parse(fs.readFileSync(backupFile, 'utf8'));

    for (const { path: filePath, content } of Object.values(record.files)) {
      if (content === null) {
        if (fs.existsSync(filePath)) fs.rmSync(filePath, { force: true });
      } else {
        fs.mkdirSync(path.dirname(filePath), { recursive: true });
        fs.writeFileSync(filePath, content, 'utf8');
      }
    }
  }

  function list() {
    return fs.readdirSync(backupDir)
      .filter(f => f.endsWith('.json'))
      .sort()
      .reverse()
      .map(f => {
        const record = JSON.parse(fs.readFileSync(path.join(backupDir, f), 'utf8'));
        return { id: record.id, ts: record.ts };
      });
  }

  function latest() {
    const all = list();
    return all.length ? all[0].id : null;
  }

  return { snapshot, restore, list, latest };
}

module.exports = backupStore;
