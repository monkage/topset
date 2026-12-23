# Topset

A free workout app for Android. This is a personal project. No account, no ads, and I do not collect any data. React Native (Expo) and TypeScript.

[Get the newest version](https://github.com/monkage/topset/releases/latest) | [Privacy policy](PRIVACY.md) | [Terms](TERMS.md) | [Security](SECURITY.md)

## Disclaimer

Topset is a personal project, free and shared as it is, with no warranty of any kind. It is not medical, fitness or diet advice. Suggested weights and food numbers are estimates and can be wrong. Lifting can cause serious injury, and you use this app and train at your own risk. As far as the law allows, the maker is not responsible for any injury, loss or damage that comes from using it. Installing or using Topset means you accept the [terms](TERMS.md).

## How it is built

- `src/engine.ts`: how the next weight is chosen. No screens in here, so it is the best file to read first. Tests are in `src/engine.test.ts`.
- `src/data/exercises.ts`: the exercises, form cues, starter workouts and templates.
- `src/store.ts`: what gets saved on the phone.
- `src/backup.ts`: what a backup holds and how one is checked. `plugins/backup.js` sets what Android may back up.
- `src/screens/`: one file per screen.
- `src/data/legal.ts`: the privacy policy and terms. Run `npm run legal` after changing them, and raise `LEGAL_V` if the meaning changed.

## Run it

    npm install
    npm run web      # in a browser, with example history
    npm test

## Try it on an emulated phone

Push to a branch that starts with `try/`. GitHub then installs the app on an emulated phone, restores a file, logs a set, deletes the app, reinstalls it and checks that everything comes back. Nothing is released from there.

## Release an update

1. Raise `version` and `versionCode` in `app.json`.
2. Write what changed in `WHATS-NEW.md`, one `- ` line each.
3. Push to `main`. The "Build APK" action tests, builds, signs and puts it on the Releases page. Everyone's app then shows the update popup.

It is signed with the `TOPSET_KEY` repository secret. Without that key the build still runs, but nothing is released. Keep a copy of the key: Android only accepts updates signed with the same one.

## Credits

Exercise drawings: Everkinetic (everkinetic.com), CC BY-SA 4.0, recoloured and aligned. The changed drawings in `assets/ex` stay under the same licence.
Food list: TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products: Open Food Facts, ODbL.
Body map: react-native-body-highlighter, MIT. Font: Sofia Sans, OFL.
