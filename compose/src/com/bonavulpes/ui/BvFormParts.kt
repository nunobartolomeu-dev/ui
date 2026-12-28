package com.bonavulpes.ui

import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.BasicTextField
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.SolidColor
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.graphics.StrokeJoin
import androidx.compose.ui.graphics.drawscope.DrawScope
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.graphics.drawscope.clipPath
import androidx.compose.ui.graphics.drawscope.scale
import androidx.compose.ui.graphics.vector.PathParser
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

/** One segment of a [BvSeg]: a label, an optional second line (e.g. a count under a difficulty name) and an optional picture before it. */
class BvSegOption(
  val label: String,
  val sub: String? = null,
  val enabled: Boolean = true,
  val leading: (@Composable () -> Unit)? = null,
)

/**
 * Segmented control (CSS `.bv-seg`): sunken track, the selected segment is solid accent with a small shadow.
 * [radio] false = tabs (`Role.Tab`, switches a panel); true = a single choice (`Role.RadioButton`, e.g. theme, difficulty).
 * Segments share the width equally; a long label wraps and the others grow with it.
 */
@Composable
fun BvSeg(
  options: List<BvSegOption>,
  selected: Int,
  onSelect: (Int) -> Unit,
  modifier: Modifier = Modifier,
  radio: Boolean = false,
  enabled: Boolean = true,
) {
  val c = Bv.colors
  val s = Bv.shape
  val track = RoundedCornerShape(s.radiusBase + 3.dp)
  Row(
    modifier
      .height(IntrinsicSize.Min)
      .background(c.sunken, track)
      .border(BorderStroke(s.borderWidthSoft, c.softLine), track)
      .padding(3.dp),
    horizontalArrangement = Arrangement.spacedBy(2.dp),
  ) {
    options.forEachIndexed { i, o ->
      BvSegItem(o, i == selected, enabled && o.enabled, radio, { onSelect(i) }, Modifier.weight(1f).fillMaxHeight())
    }
  }
}

@Composable
private fun BvSegItem(
  o: BvSegOption,
  on: Boolean,
  enabled: Boolean,
  radio: Boolean,
  onClick: () -> Unit,
  modifier: Modifier,
) {
  val c = Bv.colors
  val s = Bv.shape
  val source = remember { MutableInteractionSource() }
  val hovered by source.collectIsHoveredAsState()
  val focused by source.collectIsFocusedAsState()
  val shape = RoundedCornerShape(s.radiusBase)
  val bg =
    when {
      on -> c.accent
      hovered && enabled -> c.hoverStrong
      else -> Color.Transparent
    }
  val fg =
    when {
      !enabled -> c.disabled
      on -> c.onAccent
      hovered -> c.ink
      else -> c.muted
    }
  Column(
    modifier
      .defaultMinSize(minHeight = s.controlSm)
      .bvShadow(if (on) s.shadowOffset / 3 else 0.dp, shape, c.shadowColor)
      .background(bg, shape)
      .then(if (focused) Modifier.border(BorderStroke(s.borderWidth + 1.dp, c.focus), shape) else Modifier)
      .hoverable(source, enabled)
      .selectable(on, source, indication = null, enabled = enabled, role = if (radio) Role.RadioButton else Role.Tab, onClick = onClick)
      .padding(horizontal = 6.dp, vertical = 4.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.Center,
  ) {
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically) {
      o.leading?.invoke()
      Text(
        o.label,
        color = fg,
        style =
          TextStyle(
            fontFamily = Bv.fonts.display,
            fontWeight = FontWeight.Bold,
            fontSize = 14.sp,
            lineHeight = 17.sp,
            textAlign = TextAlign.Center,
          ),
        maxLines = 3,
      )
    }
    if (o.sub != null) Text(o.sub, color = fg, style = TextStyle(fontSize = 11.sp), maxLines = 1)
  }
}

/**
 * Text field (CSS `.bv-input` in a `.bv-field`): optional [label] above, panel fill, soft outline, focus ring,
 * danger outline plus [error] text (bold, danger ink) when invalid. [hint] shows under it when there is no error.
 * [minLines] > 1 with `singleLine = false` is the textarea.
 */
@Composable
fun BvTextField(
  value: String,
  onValueChange: (String) -> Unit,
  modifier: Modifier = Modifier,
  label: String? = null,
  placeholder: String? = null,
  hint: String? = null,
  error: String? = null,
  enabled: Boolean = true,
  singleLine: Boolean = true,
  minLines: Int = 1,
  keyboardOptions: KeyboardOptions = KeyboardOptions.Default,
  keyboardActions: KeyboardActions = KeyboardActions.Default,
) {
  val c = Bv.colors
  val s = Bv.shape
  val source = remember { MutableInteractionSource() }
  val hovered by source.collectIsHoveredAsState()
  val focused by source.collectIsFocusedAsState()
  val shape = RoundedCornerShape(s.radiusBase)
  val bg =
    when {
      !enabled -> c.sunken
      hovered -> c.hover
      else -> c.panel
    }
  val edge =
    when {
      error != null -> c.danger
      focused -> c.focus
      else -> c.softLine
    }
  Column(modifier, verticalArrangement = Arrangement.spacedBy(5.dp)) {
    if (label != null) {
      Text(label, color = c.ink, style = TextStyle(fontFamily = Bv.fonts.display, fontWeight = FontWeight.Bold, fontSize = 14.sp))
    }
    BasicTextField(
      value = value,
      onValueChange = onValueChange,
      enabled = enabled,
      singleLine = singleLine,
      minLines = minLines,
      interactionSource = source,
      keyboardOptions = keyboardOptions,
      keyboardActions = keyboardActions,
      cursorBrush = SolidColor(c.accent),
      textStyle = TextStyle(color = if (enabled) c.ink else c.disabled, fontSize = 16.sp, lineHeight = 22.sp),
      modifier = Modifier.fillMaxWidth(),
      decorationBox = { inner ->
        Box(
          Modifier
            .fillMaxWidth()
            .then(if (focused && enabled) Modifier.border(BorderStroke(s.borderWidth + 1.dp, c.focus), shape) else Modifier)
            .defaultMinSize(minHeight = s.control)
            .background(bg, shape)
            .border(BorderStroke(s.borderWidthSoft, edge), shape)
            .padding(horizontal = 13.dp, vertical = 8.dp),
          contentAlignment = if (singleLine) Alignment.CenterStart else Alignment.TopStart,
        ) {
          if (value.isEmpty() && placeholder != null) Text(placeholder, color = c.muted.copy(alpha = .75f), fontSize = 16.sp)
          inner()
        }
      },
    )
    if (error != null) {
      Text(error, color = c.dangerInk, style = TextStyle(fontWeight = FontWeight.SemiBold, fontSize = 13.sp))
    } else if (hint != null) {
      Text(hint, color = c.muted, style = TextStyle(fontSize = 13.sp))
    }
  }
}

/**
 * Linear progress (CSS `.bv-progress`): sunken pill track with a soft outline, accent fill. [progress] 0..1;
 * null = indeterminate (an accent block sliding along the track; the web part uses moving stripes).
 */
@Composable
fun BvProgress(
  progress: Float?,
  modifier: Modifier = Modifier,
  small: Boolean = false,
  description: String? = null,
) {
  val c = Bv.colors
  val s = Bv.shape
  val pill = RoundedCornerShape(s.radiusPill)
  val slide =
    if (progress == null) {
      rememberInfiniteTransition(label = "bvProgress")
        .animateFloat(0f, 1f, infiniteRepeatable(tween(1100, easing = LinearEasing), RepeatMode.Restart), label = "slide")
        .value
    } else {
      0f
    }
  Box(
    modifier
      .fillMaxWidth()
      .height(if (small) 8.dp else 17.6.dp)
      .semantics { if (description != null) contentDescription = description }
      .background(c.sunken, pill)
      .border(BorderStroke(s.borderWidthSoft, c.softLine), pill)
      .clip(pill),
  ) {
    if (progress != null) {
      Box(
        Modifier
          .fillMaxWidth(progress.coerceIn(0f, 1f))
          .fillMaxHeight()
          .background(c.accent, pill),
      )
    } else {
      Canvas(Modifier.fillMaxWidth().fillMaxHeight()) {
        val w = size.width * .4f
        val x = (size.width + w) * ((slide + .35f) % 1f) - w
        drawRoundRect(c.accent, Offset(x, 0f), Size(w, size.height), CornerRadius(size.height / 2))
      }
    }
  }
}

/** Spinner (CSS `.bv-spinner`): soft-outline ring with an accent arc turning. [large] is the `--lg` size. */
@Composable
fun BvSpinner(
  modifier: Modifier = Modifier,
  large: Boolean = false,
  description: String? = null,
) {
  val c = Bv.colors
  val turn =
    rememberInfiniteTransition(label = "bvSpinner")
      .animateFloat(0f, 360f, infiniteRepeatable(tween(750, easing = LinearEasing), RepeatMode.Restart), label = "turn")
      .value
  val d: Dp = if (large) 41.6.dp else 25.6.dp
  Canvas(modifier.size(d).semantics { if (description != null) contentDescription = description }) {
    val w = (if (large) 4.dp else 3.dp).toPx()
    val arcSize = Size(size.width - w, size.height - w)
    val topLeft = Offset(w / 2, w / 2)
    drawArc(c.softLine, 0f, 360f, false, topLeft, arcSize, style = Stroke(w))
    drawArc(c.accent, -135f + turn, 90f, false, topLeft, arcSize, style = Stroke(w))
  }
}

/** The four paths of Google's "G" (same 24x24 artwork as the web part), standard colours: Google's rules forbid recolouring it. */
private val GoogleG =
  listOf(
    "M21.6 12.2c0-.7-.1-1.3-.2-1.9H12v3.7h5.4a4.6 4.6 0 0 1-2 3v2.5h3.2c1.9-1.7 3-4.3 3-7.3z" to Color(0xFF4285F4),
    "M12 22c2.7 0 5-.9 6.6-2.4l-3.2-2.5c-.9.6-2 1-3.4 1-2.6 0-4.8-1.8-5.6-4.1H3.1v2.6A10 10 0 0 0 12 22z" to Color(0xFF34A853),
    "M6.4 14a6 6 0 0 1 0-3.9V7.5H3.1a10 10 0 0 0 0 9z" to Color(0xFFFBBC05),
    "M12 6c1.5 0 2.8.5 3.8 1.5l2.8-2.8A10 10 0 0 0 3.1 7.5L6.4 10C7.2 7.8 9.4 6 12 6z" to Color(0xFFEA4335),
  )

/** Whose account a [BvProviderButton] signs in with (CSS `data-bv-provider`). */
enum class BvProvider { Google, BonaVulpes }

/**
 * Provider sign-in button (CSS `.bv-provider`): fill, stroke and text come from the provider tokens (light in a light page,
 * dark in a dark one); 1dp stroke, small radius, 40dp tall, taller when a long [text] wraps. Google's mark is the G in its
 * four colours (Google's branding rules); Bona Vulpes' is the brand logo. The mark is decorative: the label names the button.
 * [text] is the full label ("Sign in with Google", "Iniciar sessão com a Bona Vulpes"...), translate it yourself.
 */
@Composable
fun BvProviderButton(
  provider: BvProvider,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  text: String = if (provider == BvProvider.Google) "Sign in with Google" else "Sign in with Bona Vulpes",
  enabled: Boolean = true,
) {
  val c = Bv.colors
  val s = Bv.shape
  val source = remember { MutableInteractionSource() }
  val hovered by source.collectIsHoveredAsState()
  val pressed by source.collectIsPressedAsState()
  val focused by source.collectIsFocusedAsState()
  val shape = RoundedCornerShape(s.radiusSm)
  val fill =
    when {
      pressed -> blend(c.providerInk, .12f, c.providerFill)
      hovered -> blend(c.providerInk, .08f, c.providerFill)
      else -> c.providerFill
    }
  Row(
    modifier
      .heightIn(min = 40.dp)
      .background(fill, shape)
      .border(BorderStroke(1.dp, c.providerStroke), shape)
      .then(if (focused) Modifier.border(BorderStroke(3.dp, c.focus), shape) else Modifier)
      .hoverable(source, enabled)
      .clickable(source, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .padding(horizontal = 12.dp, vertical = 9.dp),
    horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.CenterHorizontally),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Canvas(Modifier.size(20.dp)) {
      when (provider) {
        BvProvider.Google -> drawGoogleG()
        BvProvider.BonaVulpes -> drawFox()
      }
    }
    Text(
      text,
      color = c.providerInk,
      style = TextStyle(fontWeight = FontWeight.Medium, fontSize = 14.sp, lineHeight = 20.sp, textAlign = TextAlign.Center),
    )
  }
}

/** [BvProviderButton] for Google. */
@Composable
fun BvGoogleButton(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  text: String = "Sign in with Google",
  enabled: Boolean = true,
) = BvProviderButton(BvProvider.Google, onClick, modifier, text, enabled)

private fun DrawScope.drawGoogleG() =
  scale(size.width / 24f, pivot = Offset.Zero) {
    GoogleG.forEach { (d, col) -> drawPath(PathParser().parsePathString(d).toPath(), col) }
  }

private fun DrawScope.drawFox() =
  scale(size.width / BV_FOX_SIZE, pivot = Offset.Zero) {
    val clip = PathParser().parsePathString(BV_FOX_CLIP).toPath()
    BvFoxShapes.forEach { shape ->
      val path = PathParser().parsePathString(shape.d).toPath()
      val style =
        Stroke(
          shape.width,
          cap = if (shape.round) StrokeCap.Round else StrokeCap.Butt,
          join = if (shape.round) StrokeJoin.Round else StrokeJoin.Miter,
        )
      val paint: DrawScope.() -> Unit = {
        shape.fill?.let { drawPath(path, it) }
        shape.stroke?.let { drawPath(path, it, style = style) }
      }
      if (shape.clipped) clipPath(clip) { paint() } else paint()
    }
  }

private fun blend(
  top: Color,
  amount: Float,
  base: Color,
): Color =
  Color(
    base.red + (top.red - base.red) * amount,
    base.green + (top.green - base.green) * amount,
    base.blue + (top.blue - base.blue) * amount,
  )
