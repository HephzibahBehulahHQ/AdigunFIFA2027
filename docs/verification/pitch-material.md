# Sourced pitch material

Grass005 from ambientCG is licensed CC0 under the provider's published licence policy. Original 2048 × 2048 colour, DirectX normal and roughness JPG bytes are bundled with source URLs, sizes and SHA-256 hashes. `python scripts/import-pitch-material.py` restores only identical reviewed bytes and rejects upstream changes.

The runtime verifies all three snapshots before showing the new surface. A failed asset leaves the existing pitch available and reports an error in diagnostics. A single 28-triangle plane adds mowing bands; no grass-blade draw calls are added. Normal maps account for the source's DirectX green-axis convention. Images are unchanged; scene colour tint, 1.4-metre tiling and weather roughness are art settings, not measured pitch properties. Snow removes the green albedo while retaining shallow surface relief; rain changes roughness. The existing animated background and opening-menu design are retained.

This reusable material is not a stadium scan and does not complete reference-quality stadium, crowd or athlete acceptance.

Validation: 252 domain tests, production build and full formatting passed. Desktop and phone map/weather checks, corrupted-asset recovery and saved-weather continuation passed (4 browser checks). The final desktop visual-tone check also passed after adjusting the scene tint; its rendered screenshot was inspected. Stadium geometry and athlete faces remain visibly below the reference target.
