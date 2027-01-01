package expo.modules.ppsspp

import java.util.Locale

/** Kotlin port of skin v2's convert_layout.py and layout.json. Pure Kotlin, no Android imports. */
object LayoutConverter {
  private fun f(v: Double) = String.format(Locale.US, "%.4f", v)

  /** widthPx excludes display cutouts. PPSSPP's units are px * 240 / dpi. */
  fun settings(widthPx: Double, heightPx: Double, dpi: Double): Map<String, Map<String, String>> {
    val w = widthPx * 240 / dpi
    val h = heightPx * 240 / dpi
    val touch = linkedMapOf(
      "ShowTouchHome" to "False", "ShowTouchUnthrottle" to "False", "ShowRightAnalogStick" to "False",
      "DPadSpacing" to f(.115 * h / 50), "ActionButtonSpacing2" to f(.14 * h / 60),
      "LeftStickHeadScale" to f((.23 * h / 89) / (.34 * h / 123))
    )
    // anchor: 0 = left, .5 = centre, 1 = right; x and y are fractions of screen height
    fun place(key: String, scaleKey: String, show: String?, anchor: Double, x: Double, y: Double, size: Double, native: Int) {
      touch["${key}X"] = f((anchor * w + x * h) / w)
      touch["${key}Y"] = f(y)
      touch[scaleKey] = f(size * h / native)
      if (show != null) touch[show] = "True"
    }
    place("LKey", "LKeyScale", "ShowTouchLTrigger", 0.0, .17, .085, .30, 115)
    place("RKey", "RKeyScale", "ShowTouchRTrigger", 1.0, -.17, .085, .30, 115)
    place("DPad", "DPadScale", "ShowTouchDpad", 0.0, .23, .39, .15, 59)
    place("AnalogStick", "AnalogStickScale", "ShowAnalogStick", 0.0, .23, .78, .34, 123)
    place("ActionButtonCenter", "ActionButtonScale", null, 1.0, -.26, .55, .165, 53)
    place("StartKey", "StartKeyScale", "ShowTouchStart", .5, .235, .92, .2, 79)
    place("SelectKey", "SelectKeyScale", "ShowTouchSelect", .5, .02, .92, .2, 79)
    place("PauseKey", "PauseKeyScale", "ShowTouchPause", .5, 0.0, .075, .1, 53)
    place("fcombo0", "comboKeyScale0", "ShowComboKey0", .5, -.18, .92, .17, 79)
    val control = linkedMapOf(
      "TouchButtonStyle" to "2", "TouchButtonOpacity" to "85",
      "Custom0Mapping" to "0x0000000000002000", // hold to fast-forward
      "Custom0Image" to "26", "Custom0Shape" to "1", "Custom0Toggle" to "False", "Custom0Repeat" to "False"
    )
    return mapOf("Control" to control, "TouchControls.Landscape" to touch)
  }

  /** Sets keys in an ini file and leaves every other line as it was. */
  fun merge(ini: String, changes: Map<String, Map<String, String>>): String {
    val out = mutableListOf<String>()
    val left = changes.mapValues { LinkedHashMap(it.value) }.toMutableMap()
    var section = ""
    fun flush() { left.remove(section)?.forEach { (k, v) -> out.add("$k = $v") } }
    for (line in ini.removePrefix("\uFEFF").lines().dropLastWhile { it.isBlank() }) {
      val t = line.trim()
      if (t.startsWith("[") && t.endsWith("]")) {
        flush()
        section = t.substring(1, t.length - 1)
        out.add(line)
      } else {
        val key = t.substringBefore('=').trim()
        val value = left[section]?.remove(key)
        out.add(if (value != null) "$key = $value" else line)
      }
    }
    flush()
    left.forEach { (name, keys) -> out.add("[$name]"); keys.forEach { (k, v) -> out.add("$k = $v") } }
    return out.joinToString("\n", postfix = "\n")
  }
}
