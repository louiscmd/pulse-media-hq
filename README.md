# Pulse Media HQ

The HQ for Pulse Media. Live at **pulse-media-hq.vercel.app** (deployed by Vercel from this repo on every push to `main`).

The home screen has three apps:

- **Logbook**: opens the logbook in Claude (`artifact/` holds that version).
- **Invoice manager** (`/invoices/`): invoices and weekly payments per client with a paid or unpaid status. Protected by a password.
- **DM Pilot**: a shortcut to the local DM Pilot app at `http://127.0.0.1:4777` (code in [louiscmd/DMpilot](https://github.com/louiscmd/DMpilot)). It only opens on the computer where DM Pilot is running.

## How the invoice manager works

| Path | What it does |
| --- | --- |
| `index.html` | HQ home screen |
| `invoices/index.html` | Invoice manager page with sign in |
| `api/auth.js` | Set the password once, sign in, sign out |
| `api/data.js` | Read invoices and change a status |
| `api/_lib.js` | Storage and session helpers |

Data lives in a private Vercel Blob store connected to the project. Every save writes a new file under `data/` and the newest one wins, so a read never gets an old cached copy. The last 30 versions are kept.

The password is stored only as a scrypt hash. Sessions are signed cookies that last 180 days.

Environment variables on the Vercel project:

| Name | Purpose |
| --- | --- |
| `BLOB_READ_WRITE_TOKEN` | Added by Vercel when the Blob store is connected |
| `SETUP_CODE` | One-time code needed to set the first password |
| `INVOICE_SEED` | Starting invoice data, used once when the store is empty |

Client data is never committed to this repo.

## Claude version

`artifact/index.html` is the version published as a Claude artifact. It saves through Claude's own storage and only works inside Claude, so Vercel doesn't deploy that folder.
