package com.monkage.topset.keep

import android.app.backup.BackupAgent
import android.app.backup.BackupDataInput
import android.app.backup.BackupDataOutput
import android.app.backup.FullBackupDataOutput
import android.content.Context
import android.os.Build
import android.os.ParcelFileDescriptor
import java.io.File

/** Small notes about backups. They sit in a folder Android never backs up, so they always describe this phone. */
object Notes {
  const val CLOUD = "keep-cloud"
  const val TOO_BIG = "keep-too-big"
  const val RESTORED = "keep-restored"

  fun put(context: Context, name: String) {
    try { File(context.noBackupFilesDir, name).writeText(System.currentTimeMillis().toString()) } catch (_: Exception) { }
  }
  fun get(context: Context, name: String): Double =
    try { File(context.noBackupFilesDir, name).readText().trim().toDouble() } catch (_: Exception) { 0.0 }
  fun drop(context: Context, name: String) {
    try { File(context.noBackupFilesDir, name).delete() } catch (_: Exception) { }
  }
}

/** Lets Android do the backing up, and only remembers when it happened. What gets copied is set in plugins/backup.js. */
class KeepAgent : BackupAgent() {
  override fun onBackup(old: ParcelFileDescriptor?, data: BackupDataOutput?, new: ParcelFileDescriptor?) = Unit
  override fun onRestore(data: BackupDataInput?, version: Int, new: ParcelFileDescriptor?) = Unit

  override fun onFullBackup(data: FullBackupDataOutput) {
    super.onFullBackup(data)
    // Without encryption the rules leave everything out, so that run does not count.
    if (Build.VERSION.SDK_INT >= 28 && data.transportFlags and FLAG_CLIENT_SIDE_ENCRYPTION_ENABLED != 0) {
      Notes.put(this, Notes.CLOUD)
      Notes.drop(this, Notes.TOO_BIG)
    }
  }

  override fun onQuotaExceeded(size: Long, limit: Long) {
    super.onQuotaExceeded(size, limit)
    Notes.put(this, Notes.TOO_BIG)
    Notes.drop(this, Notes.CLOUD)
  }

  override fun onRestoreFinished() {
    super.onRestoreFinished()
    Notes.put(this, Notes.RESTORED)
  }
}
