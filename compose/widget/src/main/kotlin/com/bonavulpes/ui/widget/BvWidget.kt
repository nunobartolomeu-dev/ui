package com.bonavulpes.ui.widget

import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.glance.GlanceModifier
import androidx.glance.action.Action
import androidx.glance.action.clickable
import androidx.glance.appwidget.CheckBox
import androidx.glance.appwidget.CheckboxDefaults
import androidx.glance.appwidget.appWidgetBackground
import androidx.glance.appwidget.cornerRadius
import androidx.glance.background
import androidx.glance.color.ColorProvider
import androidx.glance.layout.Alignment
import androidx.glance.layout.Box
import androidx.glance.layout.Column
import androidx.glance.layout.Row
import androidx.glance.layout.fillMaxSize
import androidx.glance.layout.fillMaxWidth
import androidx.glance.layout.padding
import androidx.glance.text.FontWeight
import androidx.glance.text.Text
import androidx.glance.text.TextStyle
import com.bonavulpes.ui.BvColors
import com.bonavulpes.ui.BvDarkColors
import com.bonavulpes.ui.BvLightColors
import com.bonavulpes.ui.BvShape

/**
 * Bona Vulpes home-screen widget look (Jetpack Glance). Colours come from the generated BvTokens, light and dark
 * resolved by the system (ColorProvider day/night), radius from BvShape. Glance limits: no hard shadow, no custom
 * font (RemoteViews), corner radius needs Android 12+ (older: square corners).
 */
object BvWidget {
  private fun cp(pick: (BvColors) -> Color) = ColorProvider(day = pick(BvLightColors), night = pick(BvDarkColors))

  val panel = cp { it.panel }
  val ink = cp { it.ink }
  val muted = cp { it.muted }
  val line = cp { it.line }
  val accent = cp { it.accent }
  val onAccent = cp { it.onAccent }
  val shape = BvShape()

  val title = TextStyle(color = ink, fontSize = 16.sp, fontWeight = FontWeight.Bold)
  val body = TextStyle(color = ink, fontSize = 14.sp)
  val small = TextStyle(color = muted, fontSize = 12.sp)
}

/**
 * Outer widget surface: kit outline (line colour) around a panel, kit radius. Put the parts inside.
 * The panel fills the widget's whole size (outline and panel both), so no `fillMaxSize()` column is needed inside;
 * a part with `defaultWeight()` inside pushes the rest (e.g. the add button) to the bottom.
 */
@Composable
fun BvWidgetContainer(
  modifier: GlanceModifier = GlanceModifier,
  content: @Composable () -> Unit,
) {
  val s = BvWidget.shape
  Box(
    modifier =
      GlanceModifier
        .fillMaxSize()
        .then(modifier)
        .appWidgetBackground()
        .background(BvWidget.line)
        .cornerRadius(s.radiusLg)
        .padding(s.borderWidth),
  ) {
    Column(
      modifier =
        GlanceModifier
          .fillMaxSize()
          .background(BvWidget.panel)
          .cornerRadius(s.radiusLg - s.borderWidth)
          .padding(12.dp),
      content = { content() },
    )
  }
}

/** Title on the left, one small action (accent pill) on the right. */
@Composable
fun BvWidgetHeader(
  title: String,
  actionLabel: String,
  onAction: Action,
  modifier: GlanceModifier = GlanceModifier,
) {
  Row(modifier = modifier.fillMaxWidth().padding(bottom = 6.dp), verticalAlignment = Alignment.CenterVertically) {
    Text(title, modifier = GlanceModifier.defaultWeight(), style = BvWidget.title, maxLines = 1)
    Box(
      modifier =
        GlanceModifier
          .background(BvWidget.accent)
          .cornerRadius(BvWidget.shape.radiusPill)
          .padding(horizontal = 10.dp, vertical = 4.dp)
          .clickable(onAction),
    ) { Text(actionLabel, style = TextStyle(color = BvWidget.onAccent, fontSize = 12.sp, fontWeight = FontWeight.Bold)) }
  }
}

/** One-tap row: label with a check box. onToggle runs on tap (e.g. actionRunCallback). */
@Composable
fun BvWidgetTickRow(
  label: String,
  checked: Boolean,
  onToggle: Action,
  modifier: GlanceModifier = GlanceModifier,
) {
  CheckBox(
    checked = checked,
    onCheckedChange = onToggle,
    text = label,
    modifier = modifier.fillMaxWidth(),
    style = BvWidget.body,
    colors = CheckboxDefaults.colors(checkedColor = BvWidget.accent, uncheckedColor = BvWidget.ink),
    maxLines = 1,
  )
}

/** Full-width "+ label" button in the kit's accent. */
@Composable
fun BvWidgetAddButton(
  label: String,
  onClick: Action,
  modifier: GlanceModifier = GlanceModifier,
) {
  Box(modifier = modifier.fillMaxWidth().padding(top = 8.dp)) {
    Box(
      modifier =
        GlanceModifier
          .fillMaxWidth()
          .background(BvWidget.accent)
          .cornerRadius(BvWidget.shape.radiusBase)
          .padding(vertical = 8.dp)
          .clickable(onClick),
      contentAlignment = Alignment.Center,
    ) { Text("+ $label", style = TextStyle(color = BvWidget.onAccent, fontSize = 14.sp, fontWeight = FontWeight.Bold)) }
  }
}
