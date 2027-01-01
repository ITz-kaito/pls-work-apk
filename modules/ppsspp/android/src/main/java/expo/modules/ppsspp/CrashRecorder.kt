package expo.modules.ppsspp

import android.app.Activity
import android.app.ActivityManager
import android.content.ContentProvider
import android.content.ContentValues
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.widget.Button
import android.widget.LinearLayout
import android.widget.ScrollView
import android.widget.TextView
import java.io.File
import java.util.Date

/** A provider is created before Application.onCreate, so startup crashes are caught too. */
open class CrashRecorder : ContentProvider() {
  override fun onCreate(): Boolean {
    val app = context ?: return false
    val previous = Thread.getDefaultUncaughtExceptionHandler()
    Thread.setDefaultUncaughtExceptionHandler { thread, error ->
      runCatching { File(app.filesDir, "last_crash.txt").writeText("${Date()} thread ${thread.name}\n${error.stackTraceToString()}") }
      previous?.uncaughtException(thread, error)
    }
    return true
  }
  override fun query(u: Uri, p: Array<String>?, s: String?, a: Array<String>?, o: String?) = null
  override fun getType(uri: Uri): String? = null
  override fun insert(uri: Uri, values: ContentValues?): Uri? = null
  override fun delete(uri: Uri, s: String?, a: Array<String>?) = 0
  override fun update(uri: Uri, v: ContentValues?, s: String?, a: Array<String>?) = 0
}

class EmulatorCrashRecorder : CrashRecorder()

/** Second launcher icon. Runs in its own process, without React Native. */
class CrashReportActivity : Activity() {
  override fun onCreate(savedInstanceState: Bundle?) {
    super.onCreate(savedInstanceState)
    val report = StringBuilder("${Build.MANUFACTURER} ${Build.MODEL}, Android ${Build.VERSION.RELEASE}\n\n")
    val saved = File(filesDir, "last_crash.txt")
    report.append(if (saved.exists()) saved.readText().take(8000) else "No Java or JavaScript crash recorded.\n")
    if (Build.VERSION.SDK_INT >= 30) {
      val manager = getSystemService(Context.ACTIVITY_SERVICE) as ActivityManager
      manager.getHistoricalProcessExitReasons(packageName, 0, 4).forEach { exit ->
        report.append("\n--- ${exit.processName} reason=${exit.reason} status=${exit.status} ${Date(exit.timestamp)}\n${exit.description}\n")
        // Native crash traces are binary; keep the readable parts (library and function names).
        if (Build.VERSION.SDK_INT >= 31) runCatching {
          exit.traceInputStream?.use { stream ->
            val text = String(stream.readBytes(), Charsets.ISO_8859_1)
            Regex("[ -~]{5,}").findAll(text).take(80).forEach { report.append(it.value).append('\n') }
          }
        }
      }
    }
    val body = TextView(this).apply { text = report; textSize = 11f; setTextIsSelectable(true); setPadding(32, 16, 32, 16) }
    val share = Button(this).apply {
      text = "Share report"
      setOnClickListener {
        val send = Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, report.toString().take(60000))
        startActivity(Intent.createChooser(send, "Share report"))
      }
    }
    setContentView(LinearLayout(this).apply {
      orientation = LinearLayout.VERTICAL
      fitsSystemWindows = true
      addView(share)
      addView(ScrollView(this@CrashReportActivity).apply { addView(body) })
    })
  }
}
