package com.monkage.topset.keep

import android.app.Activity
import android.app.KeyguardManager
import android.content.Context
import android.content.Intent
import android.media.AudioDeviceInfo
import android.media.AudioManager
import android.net.Uri
import android.provider.OpenableColumns
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.CodedException
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.ByteArrayOutputStream

private const val NEW_FILE = 7301
private const val OLD_FILE = 7302
private const val LIMIT = 20 * 1024 * 1024
private const val READ_WRITE = Intent.FLAG_GRANT_READ_URI_PERMISSION or Intent.FLAG_GRANT_WRITE_URI_PERMISSION

class KeepException(message: String) : CodedException(message)

/** A backup file the person picks with Android's own file screen, so the app never sees any other file or account. */
class KeepModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private var waiting: Promise? = null
  private var asked: String? = null
  private var first = true

  override fun definition() = ModuleDefinition {
    Name("TopsetKeep")

    AsyncFunction("pickNew") { name: String, promise: Promise ->
      val intent = Intent(Intent.ACTION_CREATE_DOCUMENT).setType("application/json").putExtra(Intent.EXTRA_TITLE, name)
      open(intent, NEW_FILE, promise)
    }
    AsyncFunction("pickOld") { promise: Promise ->
      open(Intent(Intent.ACTION_OPEN_DOCUMENT).setType("*/*"), OLD_FILE, promise)
    }
    OnActivityResult { _, (code, result, data) ->
      if (code != NEW_FILE && code != OLD_FILE) return@OnActivityResult
      val promise = waiting ?: return@OnActivityResult
      waiting = null
      val uri = data?.data
      if (result != Activity.RESULT_OK || uri == null) promise.resolve(null) else promise.resolve(describe(uri))
    }

    AsyncFunction("write") { address: String, text: String ->
      val out = context.contentResolver.openOutputStream(Uri.parse(address), "wt") ?: throw KeepException("The file is gone")
      out.use { it.write(text.toByteArray(Charsets.UTF_8)); it.flush() }
    }
    AsyncFunction("read") { address: String ->
      val source = context.contentResolver.openInputStream(Uri.parse(address)) ?: throw KeepException("The file is gone")
      source.use {
        val all = ByteArrayOutputStream()
        val part = ByteArray(64 * 1024)
        while (true) {
          val n = it.read(part)
          if (n < 0) break
          if (all.size() + n > LIMIT) throw KeepException("The file is too big")
          all.write(part, 0, n)
        }
        all.toString("UTF-8")
      }
    }
    /** True while this phone may still write to the file without asking. A new phone never can. */
    Function("allowed") { address: String ->
      context.contentResolver.persistedUriPermissions.any { it.isWritePermission && it.uri.toString() == address }
    }
    Function("release") { address: String ->
      try { context.contentResolver.releasePersistableUriPermission(Uri.parse(address), READ_WRITE) } catch (_: SecurityException) { }
    }

    Function("status") {
      mapOf(
        "locked" to (context.getSystemService(Context.KEYGUARD_SERVICE) as KeyguardManager).isDeviceSecure,
        "cloud" to Notes.get(context, Notes.CLOUD),
        "tooBig" to (Notes.get(context, Notes.TOO_BIG) > 0),
        "restored" to (Notes.get(context, Notes.RESTORED) > 0)
      )
    }
    Function("seenRestore") { Notes.drop(context, Notes.RESTORED) }

    // Short sounds. SoundPool never stops the music someone is training to.
    Function("sound") { name: String -> if (!hushed()) Sounds.play(context, name) }
    Function("hushed") { hushed() }

    // Health Connect opens the app this way when someone taps its privacy policy link.
    OnNewIntent { asked = it.action }
    Function("asksPrivacy") {
      if (first) { first = false; asked = asked ?: appContext.currentActivity?.intent?.action }
      val yes = asked == "androidx.health.ACTION_SHOW_PERMISSIONS_RATIONALE" || asked == "android.intent.action.VIEW_PERMISSION_USAGE"
      asked = null
      yes
    }
  }

  /** On silent or vibrate nothing plays out loud, but headphones still get sound. */
  private fun hushed(): Boolean {
    val audio = context.getSystemService(Context.AUDIO_SERVICE) as AudioManager
    if (audio.ringerMode == AudioManager.RINGER_MODE_NORMAL) return false
    return audio.getDevices(AudioManager.GET_DEVICES_OUTPUTS).none {
      it.type == AudioDeviceInfo.TYPE_BLUETOOTH_A2DP || it.type == AudioDeviceInfo.TYPE_WIRED_HEADPHONES ||
        it.type == AudioDeviceInfo.TYPE_WIRED_HEADSET || it.type == AudioDeviceInfo.TYPE_USB_HEADSET || it.type == BLE_HEADSET
    }
  }

  private fun open(intent: Intent, code: Int, promise: Promise) {
    if (waiting != null) throw KeepException("Already choosing a file")
    waiting = promise
    intent.addCategory(Intent.CATEGORY_OPENABLE).addFlags(READ_WRITE or Intent.FLAG_GRANT_PERSISTABLE_URI_PERMISSION)
    try {
      appContext.throwingActivity.startActivityForResult(intent, code)
    } catch (e: Exception) {
      waiting = null
      throw e
    }
  }

  private fun describe(uri: Uri): Map<String, Any> {
    val lasting = try { context.contentResolver.takePersistableUriPermission(uri, READ_WRITE); true } catch (_: SecurityException) { false }
    val name = try {
      context.contentResolver.query(uri, arrayOf(OpenableColumns.DISPLAY_NAME), null, null, null)?.use { if (it.moveToFirst()) it.getString(0) else null }
    } catch (_: Exception) { null }
    return mapOf("uri" to uri.toString(), "name" to (name ?: "Topset backup"), "app" to (uri.authority ?: ""), "lasting" to lasting)
  }
}
