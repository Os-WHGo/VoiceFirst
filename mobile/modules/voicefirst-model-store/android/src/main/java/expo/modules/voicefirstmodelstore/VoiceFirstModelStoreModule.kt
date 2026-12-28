package expo.modules.voicefirstmodelstore

import android.app.ActivityManager
import android.content.Context
import android.net.Uri
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.File
import java.io.FileInputStream
import java.security.MessageDigest

/**
 * Read-only helpers for the opt-in local tutor model: streaming SHA-256 of a file inside the
 * app's private storage, its size, and the memory the system reports as available.
 * No network, no writes, no access outside the app sandbox.
 */
class VoiceFirstModelStoreModule : Module() {
  private fun privateFile(uri: String): File {
    val path = Uri.parse(uri).path ?: throw IllegalArgumentException("Invalid file URI")
    if (!uri.startsWith("file:///") || path.contains("..")) throw IllegalArgumentException("Invalid file URI")
    val file = File(path).canonicalFile
    val context = appContext.reactContext ?: throw IllegalStateException("No context")
    val roots = listOfNotNull(context.filesDir, context.cacheDir).map { it.canonicalPath + File.separator }
    if (roots.none { file.path.startsWith(it) }) throw SecurityException("Outside app storage")
    return file
  }

  override fun definition() = ModuleDefinition {
    Name("VoiceFirstModelStore")

    AsyncFunction("fileSizeAsync") { uri: String ->
      val file = privateFile(uri)
      if (file.isFile) file.length().toDouble() else -1.0
    }

    AsyncFunction("sha256FileAsync") { uri: String ->
      val file = privateFile(uri)
      val digest = MessageDigest.getInstance("SHA-256")
      val buffer = ByteArray(1 shl 20)
      FileInputStream(file).use { input ->
        while (true) {
          val read = input.read(buffer)
          if (read < 0) break
          digest.update(buffer, 0, read)
        }
      }
      digest.digest().joinToString("") { "%02x".format(it) }
    }

    AsyncFunction("availableMemoryMbAsync") {
      val context = appContext.reactContext ?: return@AsyncFunction -1.0
      val manager = context.getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      val info = ActivityManager.MemoryInfo()
      manager.getMemoryInfo(info)
      info.availMem / (1024.0 * 1024.0)
    }
  }
}
