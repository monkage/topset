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

## Get the APK

Push to `main` on GitHub. The "Build APK" action builds it. When it finishes, open Releases on your phone and tap the `.apk` file. Android asks you to allow installs from your browser the first time.

## Credits

Exercise drawings: Everkinetic (everkinetic.com), CC BY-SA 4.0, recoloured and aligned. The changed drawings in `assets/ex` stay under the same licence.
Food list: TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products: Open Food Facts, ODbL.
Body map: react-native-body-highlighter, MIT. Font: Sofia Sans, OFL.
