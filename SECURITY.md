# How Topset protects your data

Checked against the eight groups of the OWASP mobile app standard (MASVS). This is a self-check, not an outside audit.

| Group | What Topset does |
| --- | --- |
| Storage | Data stays in Android's private app storage, which other apps cannot open and the phone encrypts. Google backup only happens when it is encrypted with the screen lock. Videos and photos are never in it. |
| Cryptography | On the phone it relies on Android's storage encryption and Android's own backup encryption. The online backup is locked on the phone with XChaCha20-Poly1305 before it is sent. Its key comes from a 138-bit recovery code made by the phone's own random numbers (HKDF-SHA-256). The server never gets the code or the key. |
| Sign-in | Only Friends needs an account. There is no password: the phone shows a key made from the recovery code, and the server keeps only a SHA-256 of it. That key cannot open a backup. |
| Network | HTTPS only. Unencrypted connections are switched off in the app's settings. The database tables are closed to everyone. The app can only call the functions in `server/setup.sql`, each of which checks who is asking and how often. `server/check.mjs` tries to misuse them. With fight alerts on, the app asks one of those functions every few hours in the background. It only reads, and it never shows more than names and who won. The daily count of users only adds one to a total. No row belongs to a person, and only the maker's own account can read the totals. |
| Platform | The app asks only for permissions it uses. Backup files are picked with Android's own file screen, so the app sees that one file and nothing else. |
| Code | Backup files, shared splits, friends' profiles and update details are treated as untrusted: unknown, oversized or wrong values are thrown away. Updates must come from this project's releases, and Android refuses any that are not signed with the same key. |
| Tamper resistance | The code is public, so hiding it would add nothing. The signing key is the protection: only its owner can release an update. |
| Privacy | Nothing is collected unless you join Friends. Everything can be exported or erased in the app, including the account. |

Known limits:

- A backup file you save yourself is not locked with a password.
- Someone who can unlock your phone can open Topset, and with it your recovery code.
- Points, ranks and fights are worked out on each phone, so a friend who really wants to cheat can.
- On an iPhone or in a browser, data is kept by the browser. Clearing the browser's data removes it.

## Found a problem?

Open an issue at https://github.com/monkage/topset/issues. If it is serious, only say that you found something and leave the details out, because issues are public.
