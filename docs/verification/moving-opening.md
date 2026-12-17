# Continuous football opening

The opening uses the same native animated-world method as the read-only AdigunGTA2027 reference. The menu arrangement is preserved.

The previous attract mode explicitly hid every player, never advanced match physics and skipped human rig loading. The replacement shows 22 compact human rigs, loads validated selected squads or retrieves two actual squads from the shared football service, and runs an exhibition director with passing, shooting, possession and ball physics. Its wide camera follows play continuously. Match completion starts another exhibition. Opening play cannot award campaign results or overwrite saved matches.

The backdrop remains mounted across opening submenus. It stays silent and non-interactive, uses compact geometry without shadow-map rendering, and has bounded rendering frequency. This is native simulated match action. It does not claim to contain licensed broadcast highlights, authentic athlete likenesses or official current kit textures.

Local validation: 223 domain tests; browser checks for visible human actors, advancing player/ball/mixer state, changing camera position, persistent background and unchanged six-option menu. Native gameplay/facing checks and Actions publication are also required before release. Browser evidence records the actual rendered page rather than substituting promotional footage.

## Navigation budget correction

The first full moving-background Actions attempt passed 45 browser checks but timed out in two native profile/preferences flows and the desktop menu-pointer flow. Publication was blocked. Paused native scenes now reuse their last rendered frame until match state, preferences, viewport or asset status changes; controller polling continues each frame and active WebXR remains exempt. The background targets 24 frames per second and adapts actual internal render resolution between 60% and 100% of its device cap when observed frame intervals become slow, recovering quality after sustained healthy intervals. This changes rendering work, not the menu layout or test timeouts. Actual frame rate and final-asset hardware acceptance remain open.
