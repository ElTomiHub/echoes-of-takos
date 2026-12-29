# Echoes of Takos

A browser roguelike deckbuilder set in the Takos region. Build your party and follow Professor Mira’s field notes into the Spire.

[Play Echoes of Takos](https://eltomihub.github.io/echoes-of-takos/)

## Getting started

Choose **New game**, pick a starter and press **Quick start** to begin with that starter’s saved deck, or its default deck. Use **Next: deck** instead to build your own. Short tips guide the first battle of a new player’s first run. **Hide tips** turns them off on that device.

## Building a team

Each wild family knows an **Echo move**, and several families share the same one. Every Echo move is built to combine with particular starters. In **Wishlist**, a “Suits” label marks the Pokémon that work best with your chosen starter and explains why. Card rewards that repeat a move you own upgrade that copy. You can also upgrade cards at the Poké Mart or train one at a PokéCenter.

**Mira’s Lab** offers alternate signature cards for every starter. The first opens after beating the Region 1 boss with that starter, the second after winning a run. Catching 15, 30, 50 and 75 species adds items to the pool for Mira’s starting gift.

Every card shows a drawing of its move. `scripts/draw-move-art.py` creates the drawings in `assets/moves`, and `cardArt()` in `server/game-core.mjs` links moves to them. The 0.9 look lives in `assets/poke.css`, which loads last.

For each release, change the version label in `index.html` and every `?v=` in `index.html`, `coop.html` and `server/account.html` to the same number. This stops browsers from mixing old and new files. A test checks that they match.

## Accounts and cross-device saves

On the live game, open **Account & run history** and choose **Create account**. Use a username and a password of at least 15 characters. You can add an optional recovery email at registration or from the signed-in account page. Registration is immediate. The game saves your current run, completed runs, Pokédex, and decks. To resume on another device, sign in with the same username and password and select **Continue run**.

Creating your account brings in guest progress from the device you are using. To bring progress from a different device, use **Export progress** in Settings there and choose that backup when signing up. If two devices edit the same save before syncing, the account page asks which version to keep.

GitHub Pages serves the game and account page. `server/account-config.js` points to the `takos-account` Supabase Edge Function. Apply `server/supabase.sql`, `server/supabase-coop.sql`, and `server/supabase-account-recovery.sql` when provisioning a new project. The function handles its own account tokens and limits access to the game's origin. Its service key is available only to the function.

### Password reset emails

**Forgot password?** accepts a username and its saved recovery email. The reset link can be used once within 30 minutes. Changing the password signs out existing sessions while preserving the account's saves.

To send these emails, verify a sending domain with [Resend](https://resend.com/docs/dashboard/domains/introduction). In the Echoes of Takos project's Edge Function secrets, set `RESEND_API_KEY` to a sending-only key and `TAKOS_RECOVERY_FROM` to the sender address on that domain. Keep link tracking disabled for password reset emails. For self-hosting, use the same variables in the Node process environment. Players can save a recovery email while delivery is being set up.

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

## Co-op expeditions

Sign in and open **Co-op Expedition** from the game menu. Create a private two- or three-trainer room and share its invite link. Everyone chooses a different starter and can bring a saved starter deck. Each trainer draws from their own deck and gets 2 Energy per round. Play in any order and press **Ready** when you’re done. Captures are disabled in co-op, and a downed starter returns at 10% HP after a win.

This playtest covers Act 1. **Your rooms** lets each participant resume from the same account on another device. Route choices use group votes, with the host breaking ties. Rewards and decks are personal, while Gold and the gear inventory are shared.

Deploy `takos-account` with `server/supabase-account.mjs`, `server/account-validation.mjs`, `server/account-recovery.mjs`, `server/coop-service.mjs`, `server/coop-run.mjs`, and `server/game-core.mjs` in the same directory. The local account server creates and migrates its SQLite tables automatically.

Run the game, account, and co-op tests with `node --test tests/*.test.*`.

The Varoom and Revavroom animations use [archived PokéRogue sprite frames](https://github.com/pagefaultgames/pokerogue-assets/tree/9b3a0969c743baec2d4663b40d068a26e0a066fd/images/pokemon/exp) by the PokéRogue sprite contributors, repacked as animated PNGs. See the [source asset licensing terms](https://github.com/pagefaultgames/pokerogue-assets/blob/9b3a0969c743baec2d4663b40d068a26e0a066fd/README.md#licensing).

The Phantump and Trevenant animations use the [Gen 5-style sprites from Pokémon Showdown](https://play.pokemonshowdown.com/sprites/gen5ani/).
