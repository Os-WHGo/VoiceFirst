package expo.modules.voicefirstscreenoff

import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.app.Service
import android.content.Context
import android.content.Intent
import android.content.pm.ServiceInfo
import android.graphics.drawable.Icon
import android.os.Build
import android.os.IBinder
import android.os.PowerManager

/**
 * Foreground service for an opt-in guided class with the screen off.
 * It records nothing itself: it only keeps the app process, CPU and the
 * learner-granted microphone eligibility alive while a persistent
 * notification with a stop action is visible. Stopping it (from the
 * notification or the app) ends the hands-free class.
 */
class ScreenOffVoiceService : Service() {
  private var wakeLock: PowerManager.WakeLock? = null

  override fun onBind(intent: Intent?): IBinder? = null

  override fun onStartCommand(intent: Intent?, flags: Int, startId: Int): Int {
    if (intent?.action == ACTION_STOP) {
      // The learner pressed "Stop" in the notification.
      VoiceFirstScreenOffModule.notifyStopRequested()
      shutdown()
      return START_NOT_STICKY
    }
    val title = intent?.getStringExtra(EXTRA_TITLE) ?: "Mumu Talk"
    val body = intent?.getStringExtra(EXTRA_BODY) ?: ""
    val stopLabel = intent?.getStringExtra(EXTRA_STOP) ?: "Stop"
    val channelName = intent?.getStringExtra(EXTRA_CHANNEL) ?: "Mumu Talk"
    val notification = buildNotification(title, body, stopLabel, channelName)
    try {
      if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.R) {
        startForeground(NOTIFICATION_ID, notification, ServiceInfo.FOREGROUND_SERVICE_TYPE_MICROPHONE)
      } else {
        startForeground(NOTIFICATION_ID, notification)
      }
    } catch (error: Exception) {
      // Android refuses a microphone service without permission or from the background.
      VoiceFirstScreenOffModule.notifyStartFailed(error.javaClass.simpleName)
      shutdown()
      return START_NOT_STICKY
    }
    acquireWakeLock()
    running = true
    return START_NOT_STICKY
  }

  override fun onTaskRemoved(rootIntent: Intent?) {
    // Swiping the app away ends the class; nothing keeps listening.
    VoiceFirstScreenOffModule.notifyStopRequested()
    shutdown()
    super.onTaskRemoved(rootIntent)
  }

  override fun onDestroy() {
    releaseWakeLock()
    running = false
    super.onDestroy()
  }

  private fun shutdown() {
    releaseWakeLock()
    running = false
    stopForeground(STOP_FOREGROUND_REMOVE)
    stopSelf()
  }

  private fun acquireWakeLock() {
    if (wakeLock?.isHeld == true) return
    val power = getSystemService(Context.POWER_SERVICE) as? PowerManager ?: return
    wakeLock = power.newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "MumuTalk:ScreenOffClass").apply {
      setReferenceCounted(false)
      // Hard upper bound so a forgotten class cannot drain the battery indefinitely.
      acquire(MAX_CLASS_MS)
    }
  }

  private fun releaseWakeLock() {
    try { if (wakeLock?.isHeld == true) wakeLock?.release() } catch (_: Exception) {}
    wakeLock = null
  }

  private fun buildNotification(title: String, body: String, stopLabel: String, channelName: String): Notification {
    val manager = getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager
    if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) {
      val channel = NotificationChannel(CHANNEL_ID, channelName, NotificationManager.IMPORTANCE_LOW)
      channel.setShowBadge(false)
      manager.createNotificationChannel(channel)
    }
    val immutable = PendingIntent.FLAG_IMMUTABLE
    val stopIntent = Intent(this, ScreenOffVoiceService::class.java).setAction(ACTION_STOP)
    val stopPending = PendingIntent.getService(this, 1, stopIntent, immutable or PendingIntent.FLAG_UPDATE_CURRENT)
    val launch = packageManager.getLaunchIntentForPackage(packageName)
    val openPending = launch?.let { PendingIntent.getActivity(this, 2, it, immutable or PendingIntent.FLAG_UPDATE_CURRENT) }
    val builder = if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.O) Notification.Builder(this, CHANNEL_ID)
      else @Suppress("DEPRECATION") Notification.Builder(this)
    builder
      .setContentTitle(title)
      .setContentText(body)
      .setStyle(Notification.BigTextStyle().bigText(body))
      .setSmallIcon(android.R.drawable.ic_btn_speak_now)
      .setOngoing(true)
      .setCategory(Notification.CATEGORY_SERVICE)
      .setVisibility(Notification.VISIBILITY_PUBLIC)
      .addAction(Notification.Action.Builder(Icon.createWithResource(this, android.R.drawable.ic_media_pause), stopLabel, stopPending).build())
    if (openPending != null) builder.setContentIntent(openPending)
    return builder.build()
  }

  companion object {
    const val ACTION_STOP = "expo.modules.voicefirstscreenoff.STOP"
    const val EXTRA_TITLE = "title"
    const val EXTRA_BODY = "body"
    const val EXTRA_STOP = "stopLabel"
    const val EXTRA_CHANNEL = "channelName"
    private const val CHANNEL_ID = "mumu-talk-screen-off-class"
    private const val NOTIFICATION_ID = 4107
    private const val MAX_CLASS_MS = 2L * 60L * 60L * 1000L
    @Volatile var running = false
  }
}
