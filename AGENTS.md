# Echoes of Takos project instructions

## Keep the Notion catalog current

Treat the connected **Echoes of Takos** Notion page as part of any release that adds or changes Pokémon, cards, passives, objects, locations, or acquisition rules. Update the affected rows while implementing the game change and verify them before closing out the release.

- Use the shipped game data in `index.html` to check stats, effects, availability, and costs. Use the roster CSV to help reconcile species.
- Update **EoT- Wild Pokemon** for species, stats, evolutions, moves, and encounter locations. Each Pokémon can have at most one resistance.
- Update **EoT - Moves & Passives** for obtainable non-Item cards, enemy moves, and passives. Match cards by Entry ID and link them to the relevant roster entries. Equivalent variants share an active row with comma-separated IDs and all of their Pokémon linked. Skip rows with a Merged into link. Keep variants with different types, categories, costs, or effects on separate rows. Use the move’s own type icon.
- Update **EoT - Objects** for held items, trainer items, Item cards, and Evolution Stones. Record rarity and Poké Mart gold prices where defined. Give Item cards a separate Energy cost.
- Update **EoT - Types** when a release adds or changes an elemental type.

Edit existing records when possible. Verify the changed rows and links, and report any sync blocker in the release handoff.
