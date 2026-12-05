# Echoes of Takos

A browser roguelike deckbuilder set in the Takos region. Build your party and follow Professor Mira’s field notes into the Spire.

[Play Echoes of Takos](https://eltomihub.github.io/echoes-of-takos/)

## Accounts and cross-device saves

On the live game, open **Account & run history** and choose **Create account**. Use a username and a password of at least 15 characters. The game saves your current run, completed runs, Pokédex, and decks. To resume on another device, open the same page, sign in with the same username and password, and select **Continue run**.

Creating your account brings in guest progress from the device you are using. To bring progress from a different device, use **Export progress** in Settings there and choose that backup when signing up. If two devices edit the same save before syncing, the account page asks which version to keep.

GitHub Pages serves the game and account page. `server/account-config.js` points to the `takos-account` Supabase Edge Function. The live project uses `server/supabase.sql` for its storage schema. Deploy `server/supabase-account.mjs` with `server/account-validation.mjs` as a sibling. The function handles its own account tokens and limits access to the game's origin. Its service key is available only to the function.

For local development or self-hosting, the same account UI can use the Node.js 24 service and a SQLite database from one origin. It has no package dependencies.

```sh
node server/accounts.mjs
```

Open `http://127.0.0.1:3000`, then choose **Account & run history**. Local accounts use the local SQLite database.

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

The Varoom and Revavroom animations use [archived PokéRogue sprite frames](https://github.com/pagefaultgames/pokerogue-assets/tree/9b3a0969c743baec2d4663b40d068a26e0a066fd/images/pokemon/exp) by the PokéRogue sprite contributors, repacked as animated PNGs. See the [source asset licensing terms](https://github.com/pagefaultgames/pokerogue-assets/blob/9b3a0969c743baec2d4663b40d068a26e0a066fd/README.md#licensing).
