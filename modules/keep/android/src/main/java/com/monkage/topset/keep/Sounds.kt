package com.monkage.topset.keep

import android.content.Context
import android.media.AudioAttributes
import android.media.SoundPool

/** AudioDeviceInfo.TYPE_BLE_HEADSET, which older phones do not have a name for. */
const val BLE_HEADSET = 26

object Sounds {
  private val FILES = mapOf(
    "tap" to R.raw.snd_tap,
    "pop" to R.raw.snd_pop,
    "whoosh" to R.raw.snd_whoosh,
    "bell" to R.raw.snd_bell,
    "crit" to R.raw.snd_crit,
    "win" to R.raw.snd_win,
    "level" to R.raw.snd_level,
    "tick" to R.raw.snd_tick,
    "slam" to R.raw.snd_slam,
    "charge" to R.raw.snd_charge
  )
  private var pool: SoundPool? = null
  private val ids = mutableMapOf<String, Int>()
  private val ready = mutableSetOf<Int>()
  private val asked = mutableSetOf<Int>()

  @Synchronized
  fun play(context: Context, name: String) {
    val file = FILES[name] ?: return
    val p = pool ?: make().also { pool = it }
    val id = ids.getOrPut(name) { p.load(context.applicationContext, file, 1) }
    if (id in ready) p.play(id, 1f, 1f, 1, 0, 1f) else asked.add(id)
  }

  private fun make() = SoundPool.Builder().setMaxStreams(4).setAudioAttributes(
    AudioAttributes.Builder().setUsage(AudioAttributes.USAGE_GAME).setContentType(AudioAttributes.CONTENT_TYPE_SONIFICATION).build()
  ).build().apply {
    setOnLoadCompleteListener { p, id, status ->
      synchronized(this@Sounds) {
        if (status == 0) ready.add(id)
        if (asked.remove(id) && status == 0) p.play(id, 1f, 1f, 1, 0, 1f)
      }
    }
  }
}
