package com.bonavulpes.ui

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
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.disabled
import androidx.compose.ui.semantics.role
import androidx.compose.ui.semantics.selected
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

enum class BvButtonStyle { Default, Primary, Ghost }

/**
 * Chunky outlined button with a hard offset shadow (CSS `.bv-btn`, `--primary`, `--ghost`, `--sm`).
 * Hover nudges up-left, press sinks into the shadow, keyboard focus draws the accent ring.
 */
@Composable
fun BvButton(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  style: BvButtonStyle = BvButtonStyle.Default,
  small: Boolean = false,
  enabled: Boolean = true,
  interactionSource: MutableInteractionSource = remember { MutableInteractionSource() },
  content: @Composable RowScope.() -> Unit,
) {
  val c = Bv.colors
  val s = Bv.shape
  val pressed by interactionSource.collectIsPressedAsState()
  val hovered by interactionSource.collectIsHoveredAsState()
  val focused by interactionSource.collectIsFocusedAsState()
  val ghost = style == BvButtonStyle.Ghost
  val shape = RoundedCornerShape(if (small) s.radiusSm else s.radiusBase)
  val active = enabled && !pressed && hovered
  val bg =
    when {
      !enabled -> if (ghost) Color.Transparent else c.sunken
      style == BvButtonStyle.Primary -> if (active) c.accentHover else c.accent
      ghost -> if (hovered) c.hover else Color.Transparent
      else -> if (active) c.hover else c.panel
    }
  val fg =
    if (style == BvButtonStyle.Primary && enabled) {
      c.onAccent
    } else if (enabled) {
      c.ink
    } else {
      c.muted
    }
  val shadow =
    when {
      ghost || !enabled || pressed -> 0.dp
      hovered -> s.shadowOffset + 1.dp
      else -> if (small) s.shadowOffset * 2 / 3 else s.shadowOffset
    }
  val shift =
    when {
      !enabled -> 0.dp
      pressed -> s.shadowOffset
      hovered && !ghost -> -s.shadowOffset / 3
      else -> 0.dp
    }
  val borderColor =
    when {
      ghost && !hovered -> Color.Transparent
      ghost -> c.softLine
      else -> c.edge
    }
  Row(
    modifier
      .graphicsLayer {
        translationX = shift.toPx()
        translationY = shift.toPx()
      }.bvShadow(shadow, shape, c.shadowColor)
      .background(bg, shape)
      .border(BorderStroke(s.borderWidth, borderColor), shape)
      .then(if (focused && enabled) Modifier.border(BorderStroke(s.borderWidth + 1.dp, c.focus), shape) else Modifier)
      .hoverable(interactionSource, enabled)
      .clickable(interactionSource, indication = null, enabled = enabled, role = Role.Button, onClick = onClick)
      .defaultMinSize(minHeight = if (small) s.controlSm else s.control)
      .padding(horizontal = if (small) 13.dp else 18.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.CenterHorizontally),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    CompositionLocalProvider(LocalContentColor provides fg) {
      ProvideTextStyle(
        TextStyle(
          fontFamily = Bv.fonts.display,
          fontWeight = FontWeight.Bold,
          fontSize = if (small) 14.sp else 16.sp,
          lineHeight = 16.sp,
        ),
      ) {
        content()
      }
    }
  }
}

/** Panel with a soft outline and the large radius (CSS `.bv-card`); [onClick] makes it the interactive one with outline + shadow. */
@Composable
fun BvCard(
  modifier: Modifier = Modifier,
  onClick: (() -> Unit)? = null,
  content: @Composable ColumnScope.() -> Unit,
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = RoundedCornerShape(s.radiusLg)
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val hovered by source.collectIsHoveredAsState()
  val shift =
    if (onClick == null) {
      0.dp
    } else if (pressed) {
      s.shadowOffset
    } else if (hovered) {
      -s.shadowOffset * 2 / 3
    } else {
      0.dp
    }
  val shadow =
    if (onClick == null || pressed) {
      0.dp
    } else if (hovered) {
      s.shadowOffset + 2.dp
    } else {
      s.shadowOffset
    }
  Column(
    modifier
      .graphicsLayer {
        translationX = shift.toPx()
        translationY = shift.toPx()
      }.bvShadow(shadow, shape, c.shadowColor)
      .background(c.panel, shape)
      .border(if (onClick == null) BorderStroke(s.borderWidthSoft, c.softLine) else BorderStroke(s.borderWidth, c.edge), shape)
      .then(
        if (onClick ==
          null
        ) {
          Modifier
        } else {
          Modifier.hoverable(source).clickable(source, indication = null, role = Role.Button, onClick = onClick)
        },
      ).padding(PaddingValues(20.dp)),
    verticalArrangement = Arrangement.spacedBy(8.dp),
    content = content,
  )
}

enum class BvBadgeColor { Success, Accent, Warning, Danger, Info }

/** Pill label (CSS `.bv-badge`): status colour fill, dark text, translucent outline. */
@Composable
fun BvBadge(
  text: String,
  modifier: Modifier = Modifier,
  color: BvBadgeColor = BvBadgeColor.Success,
) {
  val c = Bv.colors
  val s = Bv.shape
  val bg =
    when (color) {
      BvBadgeColor.Success -> c.success
      BvBadgeColor.Accent -> c.accent
      BvBadgeColor.Warning -> c.warning
      BvBadgeColor.Danger -> c.danger
      BvBadgeColor.Info -> c.info
    }
  val fg = if (color == BvBadgeColor.Accent) c.onAccent else c.onStatus
  val shape = RoundedCornerShape(s.radiusPill)
  Text(
    text,
    color = fg,
    fontWeight = FontWeight.ExtraBold,
    fontSize = 14.sp,
    lineHeight = 21.sp,
    maxLines = 1,
    modifier =
      modifier
        .background(
          bg,
          shape,
        ).border(BorderStroke(s.borderWidthSoft, c.line.copy(alpha = .55f)), shape)
        .padding(horizontal = 11.dp, vertical = 2.dp),
  )
}

/** Identity-colour dot (CSS `.bv-dot`): a small round dot in a player / seat / member colour, with the soft edge. Decorative: put the name beside it. */
@Composable
fun BvDot(
  color: Color,
  modifier: Modifier = Modifier,
  size: androidx.compose.ui.unit.Dp = 12.dp,
) {
  Box(
    modifier
      .size(size)
      .background(color, CircleShape)
      .border(BorderStroke(Bv.shape.borderWidthSoft, Bv.colors.edge), CircleShape),
  )
}

/** Colour chip (CSS `.bv-swatch`): round or square, selected = ring in the ink colour, locked = struck through and dimmed (no click). */
@Composable
fun BvSwatch(
  color: Color,
  contentDescription: String,
  selected: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  locked: Boolean = false,
  square: Boolean = false,
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = if (square) RoundedCornerShape(s.radiusSm) else CircleShape
  Box(
    modifier
      .size(40.dp)
      .alpha(if (locked) .55f else 1f)
      .then(if (selected) Modifier.border(BorderStroke(3.dp, c.ink), shape).padding(3.dp) else Modifier)
      .background(color, shape)
      .border(BorderStroke(s.borderWidth, c.edge), shape)
      .semantics {
        this.contentDescription = contentDescription
        role = Role.Button
        this.selected = selected
        if (locked) disabled()
      }.clickable(enabled = !locked, onClick = onClick),
    contentAlignment = Alignment.Center,
  ) {
    if (locked) {
      Canvas(Modifier.fillMaxSize()) {
        drawLine(
          c.ink,
          Offset(size.width * .92f, size.height * .08f),
          Offset(size.width * .08f, size.height * .92f),
          strokeWidth = 3.dp.toPx(),
        )
      }
    }
  }
}
