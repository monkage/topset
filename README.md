# Topset

A private workout app for one Android phone. React Native (Expo) and TypeScript.

- `src/engine.ts`: how the next weight is chosen. No screens in here, so it is the best file to read first. Tests are in `src/engine.test.ts`.
- `src/data/exercises.ts`: the exercises, form cues, starter workouts and templates.
- `src/store.ts`: what gets saved on the phone.
- `src/screens/`: one file per screen.

## Run it

    npm install
    npm run web      # in a browser, with example history
    npm test

## Release an update

1. Raise `version` and `versionCode` in `app.json`.
2. Write what changed in `WHATS-NEW.md`, one `- ` line each.
3. Push to `main`. The "Build APK" action tests, builds, signs and puts it on the Releases page. Everyone's app then shows the update popup.

It is signed with the `TOPSET_KEY` repository secret. Without that key the build still runs, but nothing is released. Keep a copy of the key: Android only accepts updates signed with the same one.

## Credits

Exercise drawings: Everkinetic (everkinetic.com), CC BY-SA 4.0, recoloured and aligned. The changed drawings in `assets/ex` stay under the same licence.
Food list: TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products: Open Food Facts, ODbL.
Body map: react-native-body-highlighter, MIT. Font: Sofia Sans, OFL.
