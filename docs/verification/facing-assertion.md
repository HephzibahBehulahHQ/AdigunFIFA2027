# Rendered facing verification

Release run 50144465531 stopped before deployment: the phone rig test measured a 0.826 cosine between final rendered facing and the displacement across 500 ms. That displacement is not an instantaneous heading: keyboard movement follows the changing camera basis and player separation can deflect positions.

Expose the simulated angle in the existing read-only diagnostics. For each of four movement directions, require actual movement, positive forward progress and rendered anatomical front alignment with the instantaneous simulation heading above 0.999. The GLB asset tests separately verify that both models' toes point along positive Z. A reversed rendered model fails the direct heading assertion. No timeout or deployment gate is relaxed.

Local validation: 239 domain tests and production build passed. Desktop and phone checks each passed twice (4/4). The complete Actions release must pass independently.
