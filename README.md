# DevSwitch

> One command to switch your entire developer identity — Git, SSH, Vercel, Docker, Kubernetes, and browser profile.

```
devswitch use work
✓ Switched to "SAP Work"
```

---

## The Problem

You're working on a personal project. Then you switch to your day job. Now you have to:

- Change `~/.gitconfig` so commits go to the right email
- Point SSH at the right key for GitHub
- Log out of Vercel and log back in
- Switch Docker registry credentials
- Change your `kubectl` context
- Open a different Chrome profile

That's 6 manual steps. Every. Time. You. Switch.

DevSwitch does all 6 in one command, atomically — if anything fails, it rolls back everything.

---

## Install

```bash
npm install -g devswitch
```

**Requirements:** Node.js 18+, macOS or Linux (Windows support coming)

---

## Quick Start

**1. Add your profiles:**
```bash
devswitch add
```
The wizard walks you through Git, SSH, Vercel, Docker, Kubernetes, and browser config. Sensitive tokens are stored in your OS keychain — never in plain files.

**2. Switch identity:**
```bash
devswitch use work
devswitch use personal
```

**3. See what's active:**
```bash
devswitch status
```

**4. Dry-run before switching:**
```bash
devswitch test-switch work
```
Shows exactly what would change, no files written.

**5. Oops, roll back:**
```bash
devswitch rollback
```
Restores the last snapshot taken before your previous switch.

---

## What Gets Switched

| Service | What changes |
|---|---|
| **Git** | `~/.gitconfig` — per-profile `user.name`, `user.email`, via `[includeIf]` blocks |
| **SSH** | `~/.ssh/config` — `Host` alias blocks per profile |
| **Vercel** | `~/.local/share/com.vercel.cli/auth.json` — token from OS keychain |
| **Docker** | `~/.docker/config.json` — `auths` block swap |
| **Kubernetes** | `~/.kube/config` — `current-context` field |
| **Browser** | Launches Chrome with `--profile-directory` flag |

---

## Safety

DevSwitch is designed to never leave you in a broken state:

- **Snapshot before every switch** — your current config is backed up to `~/.devswitch/backups/`
- **Atomic** — if any service fails mid-switch, everything rolls back to the backup
- **Non-destructive Git** — uses `[includeIf]` blocks, never fully replaces your `~/.gitconfig`
- **Secrets in OS keychain** — tokens are stored via the system keychain (macOS Keychain / libsecret / Windows Credential Manager), never written to disk in config files

---

## Commands

```
devswitch add                  Add a new profile (interactive wizard)
devswitch use <profile>        Switch to a profile
devswitch list                 List all profiles
devswitch status               Show active profile
devswitch test-switch <name>   Dry-run: preview changes without applying
devswitch rollback             Restore the previous backup
```

---

## Config

Profiles are stored in `~/.devswitch/config.json`. Secrets are **not** in this file — they live in your OS keychain.

Example profile shape:
```json
{
  "name": "work",
  "displayName": "SAP Work",
  "git":     { "userName": "Your Name", "userEmail": "you@company.com", "gitDirs": ["~/work/"] },
  "ssh":     { "host": "github-work", "identityFile": "~/.ssh/id_ed25519_work" },
  "vercel":  { "teamId": "team_abc123" },
  "docker":  { "auths": {} },
  "kube":    { "context": "prod-cluster" },
  "browser": { "chrome": "Profile Work" }
}
```

---

## Contributing

Issues and PRs welcome. The codebase is intentionally simple — one file per service, full test suite, no framework.

```bash
git clone https://github.com/YOUR_USERNAME/devswitch
cd devswitch
npm install
npm test
```

---

## License

MIT
