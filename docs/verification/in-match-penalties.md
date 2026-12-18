# In-match penalty kicks

Detected direct-free-kick fouls in the defending penalty area now produce a penalty kick in the existing match rather than a free kick at the offender's position. Area lines count as inside. Directions follow the current half. Foul headings use their wrapped angular difference; the offence point follows the fouled player. Opposing outfielders can challenge a controlled attacker in their box, so the player can earn a penalty through actual simulated play. Clean challenges update the last-touch team.

## Rule sources and scope

Sources: [IFAB Law 12](https://www.theifab.com/laws/latest/fouls-and-misconduct/), [Law 14](https://www.theifab.com/laws/latest/the-penalty-kick/) and [field geometry](https://www.theifab.com/laws/latest/the-field-of-play/), consulted 18 December 2026. Large source pages were converted to clean Markdown outside the product before extracting the relevant rules.

On the fixed 105 × 68 m pitch, the penalty mark is 11 m from the goal line. Setup places the identified taker at the stationary ball, the defending goalkeeper on the goal line, and other players behind the mark, outside the area and at least 9.15 m from the ball. Mark/arc graphics follow these distances. The fouled player is the game-selected taker; this is not a claim about a club's official penalty specialist.

Keyboard, mouse, controller axes and touch controls aim the kick and hold/release Shoot. The player can move the defending keeper along the line before an opposing AI kick. After release the ball uses the ordinary match's flight, catch, goal and restart physics: no goal is assigned in advance. The AI keeper commits independently of the user's chosen aim. Misses, saves and live rebounds continue through normal play. A taker reclaiming the ball before any other player touches it concedes an indirect free kick.

An awarded kick may finish before halftime/fulltime or an extra-time interval ends. The clock caps at the period boundary while the kick remains live. A miss, stop or possession ends an extended kick without playable follow-up; a goal is counted before its interval/fulltime event. Ordinary halftime/fulltime behavior remains covered by the existing tests.

## Recovery and presentation

Setup, aim and flight data fit the existing saved-restart record. Validation checks team/end, actors, aim, period extension, the stationary mark, the goalkeeper line and the waiting-player exclusion area. Invalid or inconsistent saves are rejected. The box-challenge timer is saved; older saves without it remain valid. Physical flight/replay frames retain the ordinary source-player identities.

A behind-the-taker camera makes aim direction consistent at both ends. Compact input layouts use the directional controls and Shoot, hide irrelevant commands and the tactical radar during the kick, and keep the player's actual identification clear of the action. Desktop presets remain available. Penalty and free-kick commentary are distinct. These controls reuse the existing first-interaction sound policy.

## Remaining limits

The existing foul-detection heuristic is still an approximation. This does not deliver full disciplinary/card, handball/body-part, accidental double-contact or referee realism, injury-added time, advanced kicking/diving motion capture, authentic 3D athlete likenesses, real stadium geometry or physical headset acceptance. Those retained requirements remain open. No stadium model without acceptable reuse terms was imported.

Local validation: 289 domain tests passed, including both ends, actual AI box challenges, physical goals/saves/misses, keeper control, second touches, period-ending outcomes, and setup/aim/flight save integrity. Three browser checks passed on desktop, portrait touch and landscape touch, including a real AI foul, retained aim after reload and a physically scored kick. Screenshots were inspected at all compact sizes; full Actions and canonical live acceptance remain required before this update is reported live.

## Release regression and correction

The first full Actions run stopped after 69 browser passes when a retained near-end extra-time save was rewound to halftime. Eleven later cases were not run and publication was skipped. Ordinary match clocks must retain the existing interval-crossing check so a valid legacy late-match save does not invent an interval after recovery. Penalties that extend a period end that period explicitly through their kick-completion path; they do not require rewinding ordinary saved clocks. The retained legacy-save domain check now advances a short intermediate tick before full time, which covers the previously missed rewind. A direct replay of the same 179.99-second state confirms the prior code rewinds it to 90 seconds/halftime; the correction advances it to 179.991 seconds/playing. The existing UEFA browser acceptance remains unchanged.

Correction acceptance: all 289 domain tests and six focused native penalty/UEFA browser checks pass, including the unchanged extra-time completion case and actual penalty goals after reload on desktop and both touch orientations. Production build, formatting and diff checks pass. Full release Actions and canonical acceptance remain required.
