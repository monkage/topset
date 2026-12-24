// Decides what Android may back up, and drops permissions and settings the app does not need.
const { withAndroidManifest, withDangerousMod, withGradleProperties } = require('@expo/config-plugins');
const fs = require('node:fs'), path = require('node:path');

// Everything logged lives in this one database. The extra files hold changes that are not merged into it yet.
const DATA = ['RKStorage', 'RKStorage-journal', 'RKStorage-wal'];
// Videos and photos would pass Google's 25 MB limit, and then nothing would be backed up. They only move from phone to phone.
const FILES = ['clips', 'photos'];
const rows = (pad, list, domain, extra = '') => list.map((p) => `${pad}<include domain="${domain}" path="${p}"${extra} />`).join('\n');

// Android 12 and later.
const NEW = `<?xml version="1.0" encoding="utf-8"?>
<data-extraction-rules>
  <!-- Only backed up when Google cannot read it, which needs a screen lock. -->
  <cloud-backup disableIfNoEncryptionCapabilities="true">
${rows('    ', DATA, 'database')}
  </cloud-backup>
  <device-transfer>
${rows('    ', DATA, 'database')}
${rows('    ', FILES, 'file')}
  </device-transfer>
</data-extraction-rules>
`;
// Android 9 to 11. Android 8 cannot encrypt the backup, so nothing is sent from it.
const OLD = `<?xml version="1.0" encoding="utf-8"?>
<full-backup-content>
${rows('  ', DATA, 'database', ' requireFlags="clientSideEncryption"')}
${rows('  ', DATA, 'database', ' requireFlags="deviceToDeviceTransfer"')}
${rows('  ', FILES, 'file', ' requireFlags="deviceToDeviceTransfer"')}
</full-backup-content>
`;

module.exports = (config) => {
  config = withDangerousMod(config, ['android', (c) => {
    const dir = path.join(c.modRequest.platformProjectRoot, 'app/src/main/res/xml');
    fs.mkdirSync(dir, { recursive: true });
    fs.writeFileSync(path.join(dir, 'backup_new.xml'), NEW);
    fs.writeFileSync(path.join(dir, 'backup_old.xml'), OLD);
    return c;
  }]);
  // The storage library stops saving at 6 MB unless told otherwise.
  config = withGradleProperties(config, (c) => {
    c.modResults = [...c.modResults.filter((q) => q.key !== 'AsyncStorage_db_size_in_MB'), { type: 'property', key: 'AsyncStorage_db_size_in_MB', value: '20' }];
    return c;
  });
  return withAndroidManifest(config, (c) => {
    Object.assign(c.modResults.manifest.application[0].$, {
      'android:allowBackup': 'true',
      'android:fullBackupOnly': 'true',
      'android:backupAgent': 'com.monkage.topset.keep.KeepAgent',
      'android:dataExtractionRules': '@xml/backup_new',
      'android:fullBackupContent': '@xml/backup_old',
      // Only the test build may talk to the test machine without HTTPS. The real app never can.
      'android:usesCleartextTraffic': process.env.TOPSET_TEST === '1' ? 'true' : 'false',
      // Android 14 and later run a memory checker in about 1 of 100 app starts. It reads past the end of the JavaScript engine's own stacks and crashes the app.
      'android:gwpAsanMode': 'never',
    });
    return c;
  });
};
