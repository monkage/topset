package com.monkage.topset.keep

import android.accounts.Account
import android.accounts.AccountManager
import android.app.Activity
import android.content.Context
import android.content.Intent
import com.google.android.gms.auth.api.identity.AuthorizationRequest
import com.google.android.gms.auth.api.identity.AuthorizationResult
import com.google.android.gms.auth.api.identity.Identity
import com.google.android.gms.common.api.Scope
import expo.modules.kotlin.Promise
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition

private const val PICK = 7401
private const val ALLOW = 7402
/** Only a hidden folder that belongs to this app. It opens no other file and no other part of the account. */
private const val FOLDER = "https://www.googleapis.com/auth/drive.appdata"

/** Asks Google for a pass to Topset's own hidden folder in someone's Drive. The pass lasts an hour and is never saved. */
class GoogleModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private var waiting: Promise? = null
  private var mail: String? = null

  override fun definition() = ModuleDefinition {
    Name("TopsetGoogle")

    /** Someone picks an account on Android's own screen, then says yes to Google. Null when they back out. */
    AsyncFunction("ask") { promise: Promise ->
      if (waiting != null) throw KeepException("Already asking")
      waiting = promise
      mail = null
      try {
        val pick = AccountManager.newChooseAccountIntent(null, null, arrayOf("com.google"), null, null, null, null)
        appContext.throwingActivity.startActivityForResult(pick, PICK)
      } catch (e: Exception) { fail(e) }
    }

    /** The same pass without showing anything. Null when Google would have to ask first. */
    AsyncFunction("quiet") { promise: Promise ->
      Identity.getAuthorizationClient(context).authorize(request(null))
        .addOnSuccessListener { promise.resolve(if (it.hasResolution()) null else it.accessToken?.let { t -> mapOf("token" to t, "mail" to null) }) }
        .addOnFailureListener { promise.reject(KeepException(it.message ?: "Google said no")) }
    }

    OnActivityResult { activity, (code, result, data) ->
      if (waiting == null) return@OnActivityResult
      if (code == PICK) picked(activity, result, data)
      if (code == ALLOW) allowed(activity, result, data)
    }
  }

  private fun request(account: Account?): AuthorizationRequest {
    val b = AuthorizationRequest.builder().setRequestedScopes(listOf(Scope(FOLDER)))
    if (account != null) b.setAccount(account)
    return b.build()
  }

  private fun picked(activity: Activity, result: Int, data: Intent?) {
    val name = data?.getStringExtra(AccountManager.KEY_ACCOUNT_NAME)
    if (result != Activity.RESULT_OK || name == null) return done(null)
    mail = name
    Identity.getAuthorizationClient(activity).authorize(request(Account(name, "com.google")))
      .addOnSuccessListener { r ->
        val more = r.pendingIntent
        if (r.hasResolution() && more != null) {
          try { activity.startIntentSenderForResult(more.intentSender, ALLOW, null, 0, 0, 0) } catch (e: Exception) { fail(e) }
        } else done(r)
      }
      .addOnFailureListener { fail(it) }
  }

  private fun allowed(activity: Activity, result: Int, data: Intent?) {
    if (result != Activity.RESULT_OK) return done(null)
    try { done(Identity.getAuthorizationClient(activity).getAuthorizationResultFromIntent(data)) } catch (e: Exception) { fail(e) }
  }

  private fun done(r: AuthorizationResult?) {
    val p = waiting
    waiting = null
    p?.resolve(r?.accessToken?.let { mapOf("token" to it, "mail" to mail) })
  }

  private fun fail(e: Exception) {
    val p = waiting
    waiting = null
    p?.reject(KeepException(e.message ?: "Google said no"))
  }
}
