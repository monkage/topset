# How Topset protects your data

Checked against the eight groups of the OWASP mobile app standard (MASVS). This is a self-check, not an outside audit.

| Group | What Topset does |
| --- | --- |
| Storage | Data stays in Android's private app storage, which other apps cannot open and the phone encrypts. Google backup only happens when it is encrypted with the screen lock. Videos and photos are never in it. |
| Cryptography | Topset has no encryption of its own. It relies on Android's storage encryption, Android's backup encryption and HTTPS. |
| Sign-in | There are no accounts, passwords or tokens, so there are none to steal. |
| Network | HTTPS only. Unencrypted connections are switched off in the app's settings. |
| Platform | The app asks only for permissions it uses. Backup files are picked with Android's own file screen, so the app sees that one file and nothing else. |
| Code | Backup files and update details are treated as untrusted: unknown, oversized or wrong values are thrown away. Updates must come from this project's releases, and Android refuses any that are not signed with the same key. |
| Tamper resistance | The code is public, so hiding it would add nothing. The signing key is the protection: only its owner can release an update. |
| Privacy | Nothing is collected. Everything can be exported or erased in the app. |

Known limits:

- A backup file you save yourself is not locked with a password.
- Someone who can unlock your phone can open Topset.
- On an iPhone or in a browser, data is kept by the browser. Clearing the browser's data removes it.

## Found a problem?

Open an issue at https://github.com/monkage/topset/issues. If it is serious, only say that you found something and leave the details out, because issues are public.
