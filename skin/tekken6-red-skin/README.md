# Tekken 6 red controller skin, checked against PPSSPP v2.0.2 (facf1f4). Not yet run in PPSSPP.

Files
- buttons.svg: copy to <memory stick>/PSP/SYSTEM/buttons.svg
- layout.json: design positions. convert_layout.py turns it into PPSSPP settings.
- ini/*.ini: converter output for five sample screens. MERGE these keys into ppsspp.ini; do not replace the file.
- build_skin.py, preview/

Checked
- 38 of 38 image IDs match PPSSPP's file and are registered in UI/UIAtlas.cpp, at their original sizes.
- ▷ = custom button 0: VIRTKEY_FASTFORWARD (hold), image I_ARROW turned 180 degrees, rectangular shape.
- Pause = PPSSPP's built-in pause button (opens the pause menu).

Fixed from the first version
- Pressed artwork is only drawn with TouchButtonStyle = 2. The default style just enlarges a held button.
- The held stick knob looked the same as the idle one.
- The bottom row overlapped the analog stick on 4:3 and 16:10 screens.
- layout.json could not be read by PPSSPP; there is now a converter.

Still needed at integration
- Run the conversion on the device (port to Kotlin) using the real screen size, density and notch-safe area.
  The converter here assumes no notch inset and PPSSPP's default UI scale.
- Write the settings on first launch only, so the player's own layout changes are kept.
