package expo.modules.voicefirstscreenoff

import android.Manifest
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.content.ContextCompat
import com.facebook.react.bridge.Arguments
import com.facebook.react.bridge.ReactContext
import com.facebook.react.bridge.UiThreadUtil
import com.facebook.react.jstasks.HeadlessJsTaskConfig
import com.facebook.react.jstasks.HeadlessJsTaskContext
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.lang.ref.WeakReference

/**
 * Opt-in "screen off" mode for a guided class on Android.
 * - Starts ScreenOffVoiceService (microphone foreground service + notification).
 * - Starts a headless JS task so React Native timers keep running with the
 *   screen off (RN pauses timers when the activity is paused otherwise).
 * It never opens the microphone itself; the existing on-device recognizer does,
 * only during a turn the guided class requests.
 */
class VoiceFirstScreenOffModule : Module() {
  private var headlessTaskId: Int? = null

  override fun definition() = ModuleDefinition {
    Name("VoiceFirstScreenOff")
    Events("onStopRequested", "onStartFailed")

    OnCreate { current = WeakReference(this@VoiceFirstScreenOffModule) }
    OnDestroy {
      stopEverything()
      if (current?.get() === this@VoiceFirstScreenOffModule) current = null
    }

    Function("isSupported") { true }
    Function("isRunning") { ScreenOffVoiceService.running }

    AsyncFunction("startAsync") { title: String, body: String, stopLabel: String, channelName: String ->
      val context = appContext.reactContext ?: return@AsyncFunction false
      if (ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) != PackageManager.PERMISSION_GRANTED)
        return@AsyncFunction false
      val intent = Intent(context, ScreenOffVoiceService::class.java)
        .putExtra(ScreenOffVoiceService.EXTRA_TITLE, title)
        .putExtra(ScreenOffVoiceService.EXTRA_BODY, body)
        .putExtra(ScreenOffVoiceService.EXTRA_STOP, stopLabel)
        .putExtra(ScreenOffVoiceService.EXTRA_CHANNEL, channelName)
      try {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) context.startForegroundService(intent)
        else context.startService(intent)
      } catch (_: Exception) {
        return@AsyncFunction false
      }
      startKeepAliveTask()
      true
    }

    AsyncFunction("stopAsync") {
      stopEverything()
      true
    }
  }

  private fun stopEverything() {
    finishKeepAliveTask()
    val context = appContext.reactContext ?: return
    try { context.stopService(Intent(context, ScreenOffVoiceService::class.java)) } catch (_: Exception) {}
  }

  private fun reactContext(): ReactContext? = appContext.reactContext as? ReactContext

  private fun startKeepAliveTask() {
    val react = reactContext() ?: return
    UiThreadUtil.runOnUiThread {
      if (headlessTaskId != null) return@runOnUiThread
      try {
        headlessTaskId = HeadlessJsTaskContext.getInstance(react).startTask(
          HeadlessJsTaskConfig(KEEP_ALIVE_TASK, Arguments.createMap(), 0L, true)
        )
      } catch (_: Exception) {
        headlessTaskId = null
      }
    }
  }

  private fun finishKeepAliveTask() {
    val react = reactContext() ?: return
    val id = headlessTaskId ?: return
    headlessTaskId = null
    UiThreadUtil.runOnUiThread {
      try { HeadlessJsTaskContext.getInstance(react).finishTask(id) } catch (_: Exception) {}
    }
  }

  companion object {
    const val KEEP_ALIVE_TASK = "MumuTalkScreenOffKeepAlive"
    @Volatile private var current: WeakReference<VoiceFirstScreenOffModule>? = null

    fun notifyStopRequested() {
      val module = current?.get() ?: return
      module.finishKeepAliveTask()
      try { module.sendEvent("onStopRequested", mapOf<String, Any>()) } catch (_: Exception) {}
    }

    fun notifyStartFailed(reason: String) {
      val module = current?.get() ?: return
      module.finishKeepAliveTask()
      try { module.sendEvent("onStartFailed", mapOf("reason" to reason)) } catch (_: Exception) {}
    }
  }
}
