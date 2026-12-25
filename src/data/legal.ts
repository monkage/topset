// The one source for both texts. `npm run legal` turns them into PRIVACY.md and TERMS.md, and a test checks they match.
/** Raise this when the meaning changes. Everyone is then asked to agree again. */
export const LEGAL_V = 5;
export type Doc = 'privacy' | 'terms';
type Block = { h?: string; p?: string[]; li?: string[] };
const HELP = 'https://github.com/monkage/topset/issues';

export const DOCS: Record<Doc, { title: string; file: string; url: string; date: string; body: Block[] }> = {
  privacy: {
    title: 'Privacy policy', file: 'PRIVACY.md', url: 'https://github.com/monkage/topset/blob/main/PRIVACY.md', date: 'December 25, 2026',
    body: [
      { p: ['Topset has no ads, and nobody tracks you. What you log stays on your phone, and the maker of the app never receives it. There are two exceptions, and both are up to you: Friends, which is off until you join or log in with Google, and feedback, when you write some. What they send is listed below. The app also counts how many people use it, without knowing who they are.'] },
      { h: 'Who makes it', p: ['Topset is a free app made by monkage, one person. Questions and requests about privacy go to the address at the end.'] },
      { h: 'What is saved on your phone', li: [
        'Your workouts, splits, notes, links, goals and settings.',
        'What you choose to tell it about yourself, such as your training goal and experience, weight, body measurements, height, age, sex, food, water and cardio.',
        'If you connect Health Connect: your steps, weight, height, sleep and resting heart rate.',
        'Videos and photos you add.',
      ], p: ['This is used only to show your progress and work out suggestions. Android keeps it in a private area that other apps cannot open. Leave out anything you do not want saved: only logging your sets is needed.'] },
      { h: 'What leaves your phone', p: ['If you have not joined Friends and have not sent feedback, the only thing Topset sends to its maker is the daily count described next. These services are contacted only for the job described, and like any website they can see your internet address.'], li: [
        'Open Food Facts: when you scan a product you have not scanned before, its barcode is sent to look it up. When you tap to search packaged food online, the words you typed are sent.',
        'GitHub: the app asks which version is newest, and downloads an update if you say yes.',
        'Google barcode reader: the camera picture is read on your phone and never sent. Google\'s reader may send Google technical details, such as your phone model, the app version and how fast it ran.',
        'Story pictures are made on your phone and go only to the app you share them with. A photo you pick for one is not saved by Topset.',
        'Links you tap, such as a YouTube video, open in another app with its own rules.',
      ] },
      { h: 'Counting how many people use it', p: ['Once a day, when you open the app, it tells the Topset server that one more phone opened it. It says whether it is an Android phone, an iPhone or something else, which version of Topset it has, whether it is new, whether this is its first time this week, and, if it comes back in its second week, how many days ago it started. The server only adds one to its totals for that day. It keeps no name, no number for your phone, and nothing you logged, so nobody can be picked out of the totals or followed from day to day. To stop made-up counts, your internet address is kept apart from the totals with a number of tries, and deleted after about two days. You can turn this off in Settings, under Privacy.'] },
      { h: 'Friends, only if you join', p: ['Joining makes an account on the Topset server. It needs a name you make up, and no email, phone number or password. The server is run by the maker of Topset and hosted by Supabase, a company that may keep the data outside your province or country. These things are kept there:'], li: [
        'Your name, your groups, and a scrambled form of a secret made on your phone, used to recognise you.',
        'Your profile, which people in your groups can see: rank, streak, points, number of medals, results of fights, your last eight workouts with their times and exercises, which muscles you trained this week, your best lifts and how much they went up. The weights you lift and your split are only shown if you turn that on. Both are off when you join.',
        'Limits worked out from your earlier results, such as the most points or workouts that are possible by now. They keep made-up numbers off the board.',
        'Splits you share with a code. Anyone with the code can see that split and your name.',
        'Your online backup, if it is on. It holds everything in a backup file, and it is locked on your phone with your recovery code before it is sent. The maker of Topset cannot open it.',
        'On Android, if alerts are on, the app asks this server every few hours whether someone started a fight with you, even when the app is closed. It sends only the scrambled secret from above, and the alert is made on your phone. No outside alert service is used. You can turn it off in Friends, under the settings button.',
        'Your internet address with a count of tries, to stop guessing and spam. It is deleted after about two days. Supabase may keep its own short-term logs.',
      ] },
      { h: 'Google login, only if you use it', p: ['Continue with Google asks for one permission: a hidden folder in your own Google Drive that belongs to Topset. Topset keeps one small file there, with your recovery code and your Topset name, and reads it back when you log in on another phone. If you have no Topset account yet, logging in makes one. It is the same account Friends uses, with the same online backup, and everything under Friends above applies to it.'], li: [
        'Topset cannot see your other files, photos, email or contacts. The permission does not allow it.',
        'Your Google name and email address are never sent to the maker of Topset. On Android the app sees which account you picked, only to show it on your screen, and does not save it.',
        'The pass Google gives the app lasts about an hour. It stays on your phone and is not saved.',
        'Anyone who can get into your Google account could use that file to open your Topset account and its backup, so protect it with a good password and two-step verification.',
        'What Topset receives from Google is used only to log you in. It is never sold, shared, used for ads or used to train AI. Topset follows the Google API Services User Data Policy, including its Limited Use requirements.',
        'To remove it, open Google Drive on the web, then Settings, Manage apps, find Topset and delete its hidden data. You can also take the permission away in your Google account. Deleting your Topset account makes the file useless, and the app also deletes the file when Google allows it without asking you again.',
      ] },
      { h: 'Feedback, only if you send it', p: ['When you send feedback in the app or on the website, the maker of Topset gets what you wrote, the kind of feedback, your name if you typed one, the version of Topset, and the kind of phone with its system version. Your account is not attached, and the time is only kept to the hour. It is stored on the same server as Friends and deleted after a year at the latest. Because nothing ties it to you, it cannot be looked up for you later, so leave out private details. Your internet address is counted for up to about two days to stop spam, and is not stored with the message.'] },
      { h: 'What friends never see', p: ['Your body weight, measurements, age, sex, height, food, water, steps, sleep, heart rate, notes, photos and videos are never part of your profile. Your rank is worked out on your phone using your weight and sex, and only the result is sent.'] },
      { h: 'Backups', li: [
        'Google backup: if backup is on in your phone\'s settings and you have a screen lock, Android saves a copy of your Topset data in your own Google account. It is locked with your screen lock before it leaves the phone, so other people cannot open it. Videos and photos are left out. You can turn it off in your phone\'s settings.',
        'Moving to a new phone: Android can copy everything straight across, including videos and photos.',
        'Backup file: if you choose a place for one, such as your Google Drive, Topset keeps it up to date there. The file is not locked with a password, so anyone you share it with can read it. It is covered by the rules of the place you picked.',
      ], p: ['These copies belong to you. The maker of Topset has no access to any of them.'] },
      { h: 'Health Connect', p: ['Connecting is optional and Android asks you about each type of data. Topset reads steps, weight, height, sleep and resting heart rate to show them and to adjust food and training suggestions. It writes your workouts, cardio and weight so your other health apps can use them. This data is never sold, never used for ads, and never shown to friends. It is part of the backups above. You can disconnect at any time in Topset or in Health Connect.'] },
      { h: 'Permissions', li: [
        'Camera: only to scan a barcode. Nothing is recorded.',
        'Notifications: rest timer, workout reminders and, if you joined Friends, fights that others started.',
        'Install apps: only to install an update you said yes to.',
        'Health data: only what you allow in Health Connect.',
      ] },
      { h: 'How long it is kept, and how to delete it', p: ['It stays until you delete it. In Settings, Backup and your data, you can export a copy, erase your history, or erase everything. Uninstalling also removes it from the phone. A backup file stays where you put it until you delete it yourself. Google backups can be deleted in your Google account, and workouts sent to Health Connect can be deleted there. If you joined Friends, open it, tap the settings button and delete your account. That removes your name, profile, fights, shared splits and online backup from the server right away. Copies in the hosting company\'s own backups disappear within about a month.'] },
      { h: 'Age', p: ['Topset is only for people aged 16 and over, and it is not meant for anyone younger. If you are 16 or older but under the age of majority where you live, ask a parent or guardian to read this with you. If you find out that someone under 16 has joined Friends, open an issue at the address below with only their Topset name, and the account will be removed.'] },
      { h: 'Changes', p: ['If this policy changes in a way that matters, the app shows you and asks again before you carry on. Older versions stay visible on GitHub.'] },
      { h: 'Contact', p: [`Use Send feedback in Settings and leave a name if you want an answer, or open an issue at ${HELP}. That page is public, so do not post personal or health details there.`] },
    ],
  },
  terms: {
    title: 'Terms of use', file: 'TERMS.md', url: 'https://github.com/monkage/topset/blob/main/TERMS.md', date: 'December 24, 2026',
    body: [
      { p: ['These terms are an agreement between you and monkage, the person who makes Topset. By ticking the box and using the app you agree to them. If you do not agree, please do not use it.'] },
      { h: 'Not medical advice', p: ['Topset gives general fitness and food information. It is not a doctor, a physiotherapist, a dietitian or a trainer, and it does not know your health. Talk to a doctor before you start if you are pregnant, injured, taking medicine, have a heart or other health condition, have had an eating disorder, or are not sure that exercise is safe for you.', 'Stop straight away and get help if you feel chest pain, dizziness, trouble breathing or sharp pain. In an emergency call your local emergency number.'] },
      { h: 'You train at your own risk', p: ['Lifting weights and other exercise can cause serious injury or, rarely, death. You accept these risks when you train. Suggested weights, reps, rest and exercises are estimates made from what you logged, and they can be wrong. You decide what to lift. Use good form, safety bars or a spotter, and equipment that is in good condition.'] },
      { h: 'Food information can be wrong', p: ['Calories, protein and other food numbers are estimates or come from databases that anyone can edit. Never use Topset to check for allergens or to manage a medical diet. Read the label.'] },
      { h: 'Who can use it', p: ['You must be at least 16. If you are 16 or older but under the age of majority where you live, a parent or guardian must read these terms and agree to them for you.'] },
      { h: 'Your data and backups', p: ['Your data is yours. It is kept on your phone and in backups that you control, as the privacy policy explains. Phones break and backups can fail, so keep a copy of anything you cannot afford to lose. The maker of Topset has no copy that can be opened and cannot get your data back for you. If you use the online backup, your recovery code is the only key to it. Lose the code and the phone, and the backup cannot be opened by anyone.'] },
      { h: 'Friends', p: ['Friends is optional. Pick a name that is not someone else\'s and is not hateful, sexual or threatening, and do not use Friends to bother or shame anyone. You decide who gets your group code, and everyone with it can see your profile. Fights and ranks are for fun and are not advice to train harder than is safe for you.', 'The maker of Topset can remove a name, group or account that breaks these rules, and can change, pause or close Friends and the online backup at any time. To report someone, open an issue at the address below without naming private details.'] },
      { h: 'Free, and provided as it is', p: ['Topset is free. It is provided "as is" and "as available", without warranties or conditions of any kind, stated or implied, as far as the law allows. It may have mistakes, change, or stop working or being updated at any time.'] },
      { h: 'Limit of liability', p: ['As far as the law allows, the maker of Topset is not responsible for any injury, illness, death, loss of data, or other loss or damage that comes from using the app or not being able to use it, including when it is caused by negligence. As far as the law allows, the most the maker can owe you in total is what you paid for the app, which is nothing.', 'Some places do not allow some of these limits. Nothing here takes away rights that the law says you cannot give up, including consumer rights, and nothing here limits responsibility that the law does not allow to be limited.'] },
      { h: 'Fair use of the app', p: ['Use Topset for yourself and within the law. Do not pass on a changed version as if it were the real one. Only install Topset and its updates from the app itself or from its GitHub page.'] },
      { h: 'Other people\'s work and services', p: ['Exercise drawings, food data and parts of the app come from others under their own licences, listed in Settings. Open Food Facts, GitHub, Google and any site you link to have their own terms, and the maker of Topset does not control them.'] },
      { h: 'Changes and ending', p: ['If these terms change in a way that matters, the app asks you to agree again. You can end this agreement at any time by deleting the app.'] },
      { h: 'Law', p: ['The laws of Ontario and of Canada that apply there govern these terms, without taking away protections you have where you live. If one part cannot be enforced, the rest still applies.'] },
      { h: 'Contact', p: [`Open an issue at ${HELP}. That page is public, so do not post personal or health details there.`] },
    ],
  },
};
export const toMarkdown = (d: Doc): string => {
  const { title, date, body } = DOCS[d];
  return [`# Topset ${title.toLowerCase()}`, `Last changed ${date}`, ...body.flatMap((b) => [...(b.h ? [`## ${b.h}`] : []), ...(b.p?.length && !(b.h && b.li && LIST_FIRST.has(b.h)) ? b.p : []), ...(b.li ? [b.li.map((q) => `- ${q}`).join('\n')] : []), ...(b.p?.length && b.h && b.li && LIST_FIRST.has(b.h) ? b.p : [])])].join('\n\n') + '\n';
};
/** Sections where the list comes before the text. */
export const LIST_FIRST = new Set(['What is saved on your phone', 'Backups']);
