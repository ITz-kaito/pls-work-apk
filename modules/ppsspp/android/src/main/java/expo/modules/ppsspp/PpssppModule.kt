package expo.modules.ppsspp

import android.app.Activity
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.util.DisplayMetrics
import expo.modules.kotlin.exception.Exceptions
import expo.modules.kotlin.modules.Module
import expo.modules.kotlin.modules.ModuleDefinition
import java.io.DataInputStream
import java.io.File

// PPSSPP is referenced by class name only, so this file does not depend on compiling its Java.
class PpssppModule : Module() {
  private val context: Context
    get() = appContext.reactContext ?: throw Exceptions.ReactContextLost()
  private fun prefs() = context.getSharedPreferences("tekken6", Context.MODE_PRIVATE)

  override fun definition() = ModuleDefinition {
    Name("Ppsspp")

    Function("getEngineStatus") {
      mapOf("engineIncluded" to true, "androidApi" to Build.VERSION.SDK_INT, "abis" to Build.SUPPORTED_ABIS.toList())
    }
    Function("getPrefs") { prefs().getString("json", "{}") ?: "{}" }
    Function("setPrefs") { json: String ->
      prefs().edit().putString("json", json).apply()
    }

    // Keeps lasting read access, then checks the file's signature.
    AsyncFunction("inspectGame") { uri: String ->
      val game = Uri.parse(uri)
      try {
        context.contentResolver.takePersistableUriPermission(game, Intent.FLAG_GRANT_READ_URI_PERMISSION)
      } catch (_: SecurityException) {
        // Already held, or the provider offers no lasting access.
      }
      try {
        val head = ByteArray(0x8006)
        DataInputStream(context.contentResolver.openInputStream(game)!!).use { it.readFully(head) }
        when {
          String(head, 0, 4) == "CISO" -> "cso"
          String(head, 0x8001, 5) == "CD001" -> "iso"
          else -> "invalid"
        }
      } catch (_: Exception) {
        "unreadable"
      }
    }

    AsyncFunction("launchGame") { uri: String, touchControls: Boolean, profile: String ->
      val activity = appContext.currentActivity ?: throw Exceptions.MissingActivity()
      prepare(activity, touchControls, profile)
      activity.startActivity(
        Intent()
          .setClassName(activity.packageName, "org.ppsspp.ppsspp.PpssppActivity")
          .setData(Uri.parse(uri))
          .addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION)
          .putExtra("org.ppsspp.ppsspp.Args", "--escape-exit --pause-menu-exit")
      )
    }
  }

  private fun prepare(activity: Activity, touchControls: Boolean, profile: String) {
    val memstick = File(activity.filesDir, "memstick")
    val system = File(memstick, "PSP/SYSTEM").apply { mkdirs() }
    File(activity.filesDir, "memstick_dir.txt").writeText(memstick.absolutePath)
    activity.assets.open("tekken6/buttons.svg").use { input ->
      File(system, "buttons.svg").outputStream().use { input.copyTo(it) }
    }

    val saved = prefs()
    val changes = mutableMapOf<String, MutableMap<String, String>>()
    // The default layout is written once, so the player's own layout is never overwritten.
    if (!saved.getBoolean("layoutApplied", false)) {
      val (width, height) = usableScreen(activity)
      LayoutConverter.settings(width, height, activity.resources.displayMetrics.densityDpi.toDouble())
        .forEach { (section, keys) -> changes[section] = keys.toMutableMap() }
    }
    // These are written only when the choice in the launcher changes.
    val touch = if (touchControls) "True" else "False"
    if (saved.getString("touch", null) != touch) {
      changes.getOrPut("Control") { mutableMapOf() }["ShowTouchControls"] = touch
    }
    if (profile != "default" && saved.getString("profile", null) != profile) {
      val (resolution, skip, auto) = when (profile) {
        "low" -> Triple("1", "1", "True")
        "high" -> Triple("3", "0", "False")
        else -> Triple("2", "0", "False")
      }
      changes["Graphics"] = mutableMapOf("InternalResolution" to resolution, "FrameSkip" to skip, "AutoFrameSkip" to auto)
    }
    if (changes.isNotEmpty()) {
      val ini = File(system, "ppsspp.ini")
      ini.writeText(LayoutConverter.merge(if (ini.exists()) ini.readText() else "", changes))
    }
    saved.edit().putBoolean("layoutApplied", true).putString("touch", touch).putString("profile", profile).apply()
  }

  /** Landscape screen size in pixels, minus display cutouts at the sides. */
  private fun usableScreen(activity: Activity): Pair<Double, Double> {
    val metrics = DisplayMetrics()
    @Suppress("DEPRECATION")
    activity.windowManager.defaultDisplay.getRealMetrics(metrics)
    var inset = 0
    if (Build.VERSION.SDK_INT >= 28) {
      val cutout = activity.window.decorView.rootWindowInsets?.displayCutout
      if (cutout != null) inset = cutout.safeInsetLeft + cutout.safeInsetRight
    }
    val long = maxOf(metrics.widthPixels, metrics.heightPixels)
    val short = minOf(metrics.widthPixels, metrics.heightPixels)
    return Pair((long - inset).toDouble(), short.toDouble())
  }
}
