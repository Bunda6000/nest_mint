# ADR-044: A spinning coin on the start-up screen

**Status:** Accepted · **Date:** 2026-12-11

**Context:** While PennyPeak starts, two screens show in turn: the start-up screen in `index.html` (before the app's code has loaded) and `SplashScreen` (while the session is checked). The first had a plain ring, the second a ring with rising dots, in different colours. Filip asked for the loading screen to be a 3D rotating coin, the Minted penny from the logo.

**Decision:**

- Both screens show the same coin: the Minted penny, gold with the ridged rim and the stamped mountain, turning on its vertical axis once every 2 seconds, tipped slightly towards the viewer so its rim shows.
- The coin is built from CSS 3D transforms: a front and a back face (the coin artwork as an inline SVG image) and seven thin discs between them that make the rim. Each face darkens as it turns away, and a soft shadow under the coin narrows as it turns edge-on. Only `transform` and `opacity` are animated, so phones run it on the graphics chip and it stays smooth on older Android phones. No image file or library is loaded.
- The `pp-coin` rules live in the `<style>` of `index.html`, so the coin shows on the very first paint, and they stay in the page. `SpinningCoin` draws the same markup with the same classes, so there is one coin in one place.
- Every coin animation is set to start at the page clock's zero (`startTime = 0`), so when `SplashScreen` replaces the first screen the coin carries on from the same angle instead of jumping back.
- The start-up screen in `index.html` takes the background and text colour of the chosen style, matching `SplashScreen`, so the hand-over can't be seen.
- With reduced motion turned on, the coin stands still, face on.

**Consequences:**

- The installed app on Android first shows the system's own launch screen (the app icon on the manifest's background colour) for a moment; the system draws that, and it can't be animated. The coin follows straight after.
- In-page loading notes (`LoadingStatus`, "Loading…" inside a screen) are unchanged.
