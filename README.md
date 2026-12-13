# Pulse Media HQ

The HQ for Pulse Media. It opens on a white home screen with three apps. Pick one to enter it and use the HQ button to come back.

- **Logbook**: log the day's numbers (new leads, leads contacted, manual messages, calls booked and held, clients signed, posts, ad spend and a note). It shows a streak, weekly totals against the 2027 game plan minimums, the month's gate with conversion rates and a 4-week history.
- **Invoice manager**: invoices and weekly payments per client with a paid or unpaid status.
- **DM Pilot**: a shortcut to the local DM Pilot app at `http://127.0.0.1:4777` (code in [louiscmd/DMpilot](https://github.com/louiscmd/DMpilot)). It only opens on the computer where DM Pilot is running.

## How it runs

`index.html` is one self-contained page published as a Claude artifact. Data is saved through the artifact's `db` capability (`window.claude.use("db")`) in these collections:

| Collection | One document per | Id |
| --- | --- | --- |
| `logs` | day | `YYYY-MM-DD` |
| `months` | month (revenue) | `YYYY-MM` |
| `clients` | invoice client | client id |
| `entries` | invoice or paid week | entry id |

Opened outside claude.ai the page still loads but says that saved data isn't available.

Views are routed on the hash: `#home` (default), `#logbook` and `#invoices`.
