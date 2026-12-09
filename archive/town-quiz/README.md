# Quiz archive and original town snapshot

Town and Quiz were archived on 9 Dec 2026. Town has since been restored to the main prototype, including its pixel and 3D toy styles.

The active town lives in `src/pods/recap/RecapGame.jsx`, with shared data, art, maps and sheets alongside it. Its artwork is served from `public/recap/` and `public/recap/toy/`. Select **Town** under **Recap: game** in the debug panel.

Quiz components and artwork remain here and are not built or served. The archived `RecapGame.jsx` is a historical snapshot, not the active entry point. Shared town/quiz data now lives in the active `src/pods/recap/data.js`; restoring Quiz should preserve the current game router and settings.
