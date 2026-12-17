# Selectable match conditions

Native match settings offer summer/clear, rain/wet pitch and winter/snow. These are selected game conditions, not claims about observed weather at a real fixture. Scene particles, fog, lighting, grass tint and wet-surface roughness change with the selection. Existing daytime/night controls now update the scene lighting as well as the interface.

Ground-ball drag uses game-tuning coefficients: summer 0.7, rain 0.52, winter 0.95 per second. These are not empirical pitch measurements. Air drag remains unchanged. Tests advance actual match physics and verify that rain rolls farther, snow rolls less and the original summer behavior is preserved.

Condition choices are saved in the active match, persist across restarts and are restored by Continue. Existing saves without a weather field default to summer. Invalid weather identifiers are rejected. Selecting weather changes the live scene; there is no fake download or prerecorded weather progress indicator.

Local evidence: 230 domain tests, production build and formatting passed. The browser check changes actual native conditions, verifies saved rain recovery, visible precipitation, resumed particle updates and returning to clear weather. Reference-quality assets, authentic atmosphere recordings, full seasonal league calendars and representative headset/device performance remain open.
