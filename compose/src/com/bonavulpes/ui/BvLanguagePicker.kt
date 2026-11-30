package com.bonavulpes.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.DropdownMenu
import androidx.compose.material3.DropdownMenuItem
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.unit.dp

/** One language entry: [code] is the app's id, [flag] a country code known to [BvFlag] (pt, gb, es, ru, fr, de, it). */
class BvLanguage(
  val code: String,
  val label: String,
  val flag: String = code,
)

/** Flag drawn with Compose (simplified, no emoji). Unknown codes draw a neutral grey tile. */
@Composable
fun BvFlag(
  flag: String,
  modifier: Modifier = Modifier,
) {
  val c = Bv.colors
  Canvas(
    modifier
      .size(24.dp, 18.dp)
      .clip(RoundedCornerShape(3.dp))
      .border(BorderStroke(1.dp, c.softLine), RoundedCornerShape(3.dp)),
  ) { drawFlag(flag, c.sunken) }
}

private fun DrawScope.bands(
  vertical: Boolean,
  colors: List<Color>,
) {
  val n = colors.size
  colors.forEachIndexed { i, col ->
    if (vertical) {
      drawRect(col, Offset(size.width * i / n, 0f), Size(size.width / n + 1f, size.height))
    } else {
      drawRect(col, Offset(0f, size.height * i / n), Size(size.width, size.height / n + 1f))
    }
  }
}

private fun DrawScope.drawFlag(
  flag: String,
  fallback: Color,
) {
  val red = Color(0xFFD52B1E)
  val white = Color.White
  val blue = Color(0xFF1F3F9B)
  when (flag) {
    "fr" -> bands(true, listOf(Color(0xFF002395), white, Color(0xFFED2939)))
    "it" -> bands(true, listOf(Color(0xFF009246), white, Color(0xFFCE2B37)))
    "de" -> bands(false, listOf(Color.Black, Color(0xFFDD0000), Color(0xFFFFCE00)))
    "ru" -> bands(false, listOf(white, Color(0xFF0039A6), Color(0xFFD52B1E)))
    "es" -> {
      drawRect(Color(0xFFAA151B))
      drawRect(Color(0xFFF1BF00), Offset(0f, size.height * .25f), Size(size.width, size.height * .5f))
    }
    "pt" -> {
      drawRect(Color(0xFFFF0000))
      drawRect(Color(0xFF006600), Offset.Zero, Size(size.width * .4f, size.height))
      val ctr = Offset(size.width * .4f, size.height / 2)
      drawCircle(Color(0xFFFFE000), size.height * .26f, ctr)
      drawCircle(red, size.height * .15f, ctr)
      drawCircle(white, size.height * .08f, ctr)
    }
    "gb" -> {
      drawRect(blue)
      val w = size.width
      val h = size.height
      drawLine(white, Offset.Zero, Offset(w, h), h * .22f)
      drawLine(white, Offset(w, 0f), Offset(0f, h), h * .22f)
      drawLine(red, Offset.Zero, Offset(w, h), h * .08f)
      drawLine(red, Offset(w, 0f), Offset(0f, h), h * .08f)
      drawRect(white, Offset(w * .4f, 0f), Size(w * .2f, h))
      drawRect(white, Offset(0f, h * .36f), Size(w, h * .28f))
      drawRect(red, Offset(w * .44f, 0f), Size(w * .12f, h))
      drawRect(red, Offset(0f, h * .42f), Size(w, h * .16f))
    }
    else -> drawRect(fallback)
  }
}

/**
 * Language dropdown with flags (CSS `.bv-lang`): a select-like button showing flag + name, a list with the current
 * language marked, selected row highlighted. State is hoisted: pass [selected] (a [BvLanguage.code]) and handle [onSelect].
 */
@Composable
fun BvLanguagePicker(
  languages: List<BvLanguage>,
  selected: String,
  onSelect: (String) -> Unit,
  label: String,
  modifier: Modifier = Modifier,
) {
  val c = Bv.colors
  val s = Bv.shape
  var open by remember { mutableStateOf(false) }
  val current = languages.firstOrNull { it.code == selected } ?: languages.first()
  val shape = RoundedCornerShape(s.radiusBase)
  Box(modifier) {
    Row(
      Modifier
        .heightIn(min = 40.dp)
        .clip(shape)
        .background(c.panel, shape)
        .border(BorderStroke(1.5.dp, c.softLine), shape)
        .clickable(role = Role.DropdownList) { open = true }
        .semantics { contentDescription = "$label: ${current.label}" }
        .padding(horizontal = 12.dp, vertical = 6.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(10.dp),
    ) {
      BvFlag(current.flag)
      Text(current.label, color = c.ink, fontFamily = Bv.fonts.body)
      Text("▾", color = c.muted)
    }
    DropdownMenu(open, { open = false }, containerColor = c.raised) {
      Column {
        languages.forEach { l ->
          val on = l.code == selected
          DropdownMenuItem(
            text = { Text(l.label, color = c.ink, fontFamily = Bv.fonts.body) },
            leadingIcon = { BvFlag(l.flag) },
            trailingIcon = { if (on) Text("✓", color = c.accent) },
            onClick = {
              open = false
              onSelect(l.code)
            },
            modifier =
              Modifier
                .background(if (on) c.hoverStrong else Color.Transparent)
                .semantics {
                  role = Role.RadioButton
                  this.selected = on
                },
          )
        }
      }
    }
  }
}
