# Echoes of Takos

A browser roguelike deckbuilder set in the Takos region. Build your party and follow Professor Mira’s field notes into the Spire.

[Play Echoes of Takos](https://eltomihub.github.io/echoes-of-takos/)

## Accounts and cross-device saves

GitHub Pages serves the guest edition. The account edition serves the same game plus an account API and SQLite database from one origin. It uses Node.js 24 and has no package dependencies.

```sh
node server/accounts.mjs
```

Open `http://127.0.0.1:3000`, then choose **Account & run history**. A second browser profile signed in with the same username and password can resume the saved game. Completed runs, Pokédex progress and deck drafts travel with the account. If two devices change the save before either syncs, the account page asks which version to keep.

On the GitHub Pages edition, **Settings → Export progress** downloads a backup. You can import it while creating an account on the account-enabled game.

For deployment, run `node server/accounts.mjs` on a Node host with a private, persistent volume. Set the following environment variables:

| Variable | Value |
| --- | --- |
| `EOT_ORIGIN` | The full public HTTPS origin, with no path or trailing slash |
| `EOT_DATABASE` | Absolute SQLite file path on the persistent volume |
| `HOST` | Bind address. Use `0.0.0.0` if the platform routes traffic to this process |
| `PORT` | The listening port assigned by the host |
| `EOT_TRUST_PROXY` | Set to `1` only behind a trusted proxy that sets the client address in `X-Forwarded-For` |

Terminate HTTPS at the hosting platform or reverse proxy, preserve the original Host header, and run a single instance with the SQLite volume attached. Back up the database using SQLite’s backup facility.

Run the game and account tests with `node --test tests/starter-run.test.cjs tests/account-sync.test.mjs`.
