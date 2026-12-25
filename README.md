# Topset

A free workout app for Android, and for iPhone as a web app. This is a personal project. No ads, and nobody is tracked. What you log stays on your phone unless you join Friends, which is optional. The app counts how many people use it, as totals only, and you can turn that off. React Native (Expo) and TypeScript.

[Website](https://monkage.github.io/topset/) | [Get the newest version](https://github.com/monkage/topset/releases/latest) | [Privacy policy](PRIVACY.md) | [Terms](TERMS.md) | [Security](SECURITY.md)

## Disclaimer

Topset is a personal project, free and shared as it is, with no warranty of any kind. It is not medical, fitness or diet advice. Suggested weights and food numbers are estimates and can be wrong. Lifting can cause serious injury, and you use this app and train at your own risk. As far as the law allows, the maker is not responsible for any injury, loss or damage that comes from using it. Topset is for people aged 16 and over. Installing or using it means you accept the [terms](TERMS.md).

## How it is built

- `src/engine.ts`: how the next weight is chosen. No screens in here, so it is the best file to read first. Tests are in `src/engine.test.ts`.
- `src/data/exercises.ts`: the exercises, form cues, starter workouts and templates.
- `src/store.ts`: what gets saved on the phone.
- `src/backup.ts`: what a backup holds and how one is checked. `plugins/backup.js` sets what Android may back up.
- `src/bring.ts`: reads Hevy, Strong and spreadsheets.
- `src/rank/rank.ts`: how ranks are worked out.
- `src/coach.ts`: the training tips. The research behind them is in `src/data/sources.ts`, which makes [SOURCES.md](SOURCES.md) with `npm run legal`.
- `src/alerts.ts`: the check for new fights while the app is closed.
- `src/online.ts`, `src/net.ts`, `src/lock.ts`: friends, the server, and locking the online backup.
- `server/setup.sql`: everything the server does. Paste it into Supabase to set one up. `server/check.mjs` tests it.
- `src/crew/`: the three mascots. How they move is in `tools/crew/moves.css`. Run `node tools/crew/build.mjs` after changing it.
- `tools/show/`: the ranks, badges, sounds, rank-ups and fights. Run `python3 tools/show/build.py` and `python3 tools/show/pictures.py` after changing them.
- `site/`: the website.
- `src/screens/`: one file per screen.
- `src/data/legal.ts`: the privacy policy and terms. Run `npm run legal` after changing them, and raise `LEGAL_V` if the meaning changed.

## Run it

    npm install
    npm run web      # in a browser, with example history
    npm test

## The server

Friends and the online backup need a free Supabase project. Without one, the app builds and works the same with those parts left out.

1. Make a project, open the SQL editor, paste `server/setup.sql` and run it.
2. In this repository, under Settings, Secrets and variables, Actions, Variables, add `TOPSET_URL` (the project's address) and `TOPSET_PUBLIC_KEY` (the publishable key, never the secret one).
3. Under Settings, Pages, set Source to GitHub Actions for the website and the iPhone version.

## Try it on an emulated phone

Push to a branch that starts with `try/`. GitHub then installs the app on an emulated phone, restores a file, logs a set, deletes the app, reinstalls it and checks that everything comes back. Nothing is released from there.

## Release an update

1. Raise `version` and `versionCode` in `app.json`.
2. Write what changed in `WHATS-NEW.md`, one `- ` line each.
3. Push to `main`. The "Build APK" action tests, builds, signs and puts it on the Releases page. Everyone's app then shows the update popup.

It is signed with the `TOPSET_KEY` repository secret. Without that key the build still runs, but nothing is released. Keep a copy of the key: Android only accepts updates signed with the same one.

## Credits

The training tips come from published research and guidelines, all listed in [SOURCES.md](SOURCES.md).

Exercise drawings: Everkinetic (everkinetic.com), CC BY-SA 4.0, recoloured and aligned. The changed drawings in `assets/ex` stay under the same licence.
Food list: TempoLife (tempolife.app), CC BY 4.0, from USDA FoodData Central. Scanned products: Open Food Facts, ODbL.
Body map: react-native-body-highlighter, MIT. Font: Sofia Sans, OFL.
