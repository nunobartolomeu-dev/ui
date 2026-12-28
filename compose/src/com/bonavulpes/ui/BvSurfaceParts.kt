package com.bonavulpes.ui

import androidx.compose.foundation.BorderStroke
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
import androidx.compose.foundation.layout.BoxScope
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.ExperimentalLayoutApi
import androidx.compose.foundation.layout.FlowRow
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.widthIn
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.verticalScroll
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ProvideTextStyle
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.graphicsLayer
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.compose.ui.window.Dialog
import androidx.compose.ui.window.DialogProperties

// Outlined surfaces: panel, tile, chip, tool button, dialog. All share one press: sink into the shadow, focus draws the ring.

/** Outline, fill and hard shadow; with [onClick] it lifts on hover, sinks when pressed and shows keyboard focus. */
@Composable
private fun Modifier.surface(
  color: Color,
  shape: Shape,
  raised: Boolean,
  edge: Color = Bv.colors.edge,
  enabled: Boolean = true,
  selected: Boolean? = null,
  role: Role = Role.Button,
  onClick: (() -> Unit)? = null,
): Modifier {
  val c = Bv.colors
  val s = Bv.shape
  val source = remember { MutableInteractionSource() }
  val pressed by source.collectIsPressedAsState()
  val hovered by source.collectIsHoveredAsState()
  val focused by source.collectIsFocusedAsState()
  val live = onClick != null && enabled
  val shift =
    when {
      !live || !raised -> 0.dp
      pressed -> s.shadowOffset
      hovered -> -s.shadowOffset / 3
      else -> 0.dp
    }
  val shadow =
    when {
      !raised || (live && pressed) -> 0.dp
      live && hovered -> s.shadowOffset + 1.dp
      else -> s.shadowOffset
    }
  val press =
    when {
      onClick == null -> Modifier
      selected == null -> Modifier.clickable(source, indication = null, enabled = enabled, role = role, onClick = onClick)
      else -> Modifier.selectable(selected, source, indication = null, enabled = enabled, role = role, onClick = onClick)
    }
  return this
    .graphicsLayer {
      translationX = shift.toPx()
      translationY = shift.toPx()
    }.bvShadow(shadow, shape, c.shadowColor)
    .background(color, shape)
    .then(if (live && (hovered || pressed)) Modifier.background(c.ink.copy(alpha = .07f), shape) else Modifier)
    .border(BorderStroke(s.borderWidth, edge), shape)
    .then(if (focused && live) Modifier.border(BorderStroke(s.borderWidth + 1.dp, c.focus), shape) else Modifier)
    .hoverable(source, live)
    .then(press)
}

/**
 * Outlined block in any fill (CSS `.bv-card` with a tint): give [color] with the [contentColor] that reads on it.
 * [raised] adds the hard shadow, [small] the smaller corners for a block inside a card, [onClick] makes the whole block a button.
 */
@Composable
fun BvPanel(
  modifier: Modifier = Modifier,
  color: Color = Bv.colors.panel,
  contentColor: Color = Bv.colors.ink,
  raised: Boolean = true,
  small: Boolean = false,
  enabled: Boolean = true,
  onClick: (() -> Unit)? = null,
  padding: PaddingValues = PaddingValues(if (small) 12.dp else 14.dp),
  content: @Composable ColumnScope.() -> Unit,
) {
  val shape = RoundedCornerShape(if (small) Bv.shape.radiusBase else Bv.shape.radiusLg)
  Column(
    modifier.surface(color, shape, raised, enabled = enabled, onClick = onClick).padding(padding),
    verticalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    CompositionLocalProvider(LocalContentColor provides contentColor) { content() }
  }
}

/** Square button for a grid, such as a level number: big, bold text in the display font. Marks (lock, tick) go in [content] with `Modifier.align`. */
@Composable
fun BvTile(
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  color: Color = Bv.colors.panel,
  contentColor: Color = Bv.colors.ink,
  enabled: Boolean = true,
  content: @Composable BoxScope.() -> Unit,
) {
  Box(
    modifier.surface(color, RoundedCornerShape(Bv.shape.radiusBase), raised = true, enabled = enabled, onClick = onClick),
    contentAlignment = Alignment.Center,
  ) {
    CompositionLocalProvider(LocalContentColor provides contentColor) {
      ProvideTextStyle(
        TextStyle(fontFamily = Bv.fonts.display, fontWeight = FontWeight.Bold, fontSize = 26.sp, lineHeight = 28.sp),
      ) { content() }
    }
  }
}

/**
 * Pill to pick one of a few things (CSS `.bv-chip`), solid accent when [selected]. [faded] = still works, but used up.
 * [quiet] = no outline until selected, and then only a soft fill, for a row that shouldn't draw attention (languages).
 * [leading] = a picture before the text, closer to the round edge than text would be.
 */
@Composable
fun BvChip(
  selected: Boolean,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  faded: Boolean = false,
  quiet: Boolean = false,
  enabled: Boolean = true,
  role: Role = Role.RadioButton,
  leading: (@Composable () -> Unit)? = null,
  content: @Composable RowScope.() -> Unit,
) {
  val c = Bv.colors
  val fill =
    when {
      quiet -> if (selected) c.accentSoft else Color.Transparent
      selected -> c.accent
      else -> c.panel
    }
  val ink =
    when {
      quiet -> if (selected) c.ink else c.muted
      selected -> c.onAccent
      faded -> c.ink.copy(alpha = .5f)
      else -> c.ink
    }
  Row(
    modifier
      .surface(
        fill,
        CircleShape,
        raised = !quiet,
        edge = if (quiet && !selected) Color.Transparent else c.edge,
        enabled = enabled,
        selected = selected,
        role = role,
        onClick = onClick,
      ).defaultMinSize(minHeight = 44.dp)
      .padding(start = if (leading != null) 6.dp else 10.dp, end = 10.dp, top = 3.dp, bottom = 3.dp),
    verticalAlignment = Alignment.CenterVertically,
    horizontalArrangement = Arrangement.spacedBy(if (leading != null) 4.dp else 6.dp),
  ) {
    CompositionLocalProvider(LocalContentColor provides ink) {
      leading?.invoke()
      content()
    }
  }
}

/** Small tool with its [icon] above a one-line [label]. [on] = a mode that is switched on (soft accent, accent outline). */
@Composable
fun BvToolButton(
  label: String,
  onClick: () -> Unit,
  modifier: Modifier = Modifier,
  on: Boolean = false,
  enabled: Boolean = true,
  icon: @Composable () -> Unit,
) {
  val c = Bv.colors
  Column(
    modifier
      .surface(
        if (on) c.accentSoft else c.panel,
        RoundedCornerShape(Bv.shape.radiusBase),
        raised = enabled,
        edge = if (on) c.accent else c.edge,
        enabled = enabled,
        onClick = onClick,
      ).defaultMinSize(minWidth = 58.dp, minHeight = Bv.shape.control)
      .padding(horizontal = 6.dp, vertical = 4.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.Center,
  ) {
    CompositionLocalProvider(LocalContentColor provides if (enabled) c.ink else c.muted) {
      icon()
      Text(label, fontSize = 12.sp, lineHeight = 14.sp, maxLines = 1, fontWeight = if (on) FontWeight.Bold else null)
    }
  }
}

/** The kit's radio dot, drawing only: put it in a row that is `selectable(role = Role.RadioButton)`. */
@Composable
fun BvRadioDot(
  selected: Boolean,
  modifier: Modifier = Modifier,
) {
  Box(modifier.size(20.dp).border(BorderStroke(Bv.shape.borderWidth, Bv.colors.edge), CircleShape).padding(4.dp)) {
    if (selected) Box(Modifier.size(12.dp).background(Bv.colors.accent, CircleShape))
  }
}

/** What a [BvDialog] shows, without the window: optional [icon], [title], scrolling [body], [actions] at the end. */
@OptIn(ExperimentalLayoutApi::class)
@Composable
fun BvDialogContent(
  modifier: Modifier = Modifier,
  title: String? = null,
  icon: (@Composable () -> Unit)? = null,
  actions: (@Composable () -> Unit)? = null,
  body: @Composable ColumnScope.() -> Unit,
) {
  val c = Bv.colors
  Column(
    modifier.surface(c.panel, RoundedCornerShape(Bv.shape.radiusLg), raised = true).padding(24.dp),
    verticalArrangement = Arrangement.spacedBy(16.dp),
  ) {
    CompositionLocalProvider(LocalContentColor provides c.ink) {
      if (icon != null) Box(Modifier.align(Alignment.CenterHorizontally)) { icon() }
      if (title != null) {
        Text(
          title,
          Modifier.fillMaxWidth().semantics { heading() },
          fontFamily = Bv.fonts.display,
          fontWeight = FontWeight.Bold,
          fontSize = 22.sp,
          lineHeight = 28.sp,
          textAlign = if (icon != null) TextAlign.Center else null,
        )
      }
      Column(
        Modifier.weight(1f, fill = false).verticalScroll(rememberScrollState()),
        verticalArrangement = Arrangement.spacedBy(12.dp),
        content = body,
      )
      if (actions != null) {
        FlowRow(
          Modifier.fillMaxWidth(),
          horizontalArrangement = Arrangement.spacedBy(10.dp, Alignment.End),
          verticalArrangement = Arrangement.spacedBy(12.dp),
        ) { actions() }
      }
    }
  }
}

/** Dialog (CSS `.bv-dialog`). Back and a tap outside call [onDismiss]; null = it closes only by choosing an action. */
@Composable
fun BvDialog(
  onDismiss: (() -> Unit)?,
  title: String? = null,
  icon: (@Composable () -> Unit)? = null,
  actions: (@Composable () -> Unit)? = null,
  body: @Composable ColumnScope.() -> Unit,
) {
  Dialog(
    onDismissRequest = { onDismiss?.invoke() },
    properties = DialogProperties(dismissOnBackPress = onDismiss != null, dismissOnClickOutside = onDismiss != null),
  ) {
    // room for the shadow, which is drawn outside the panel and would be cut by the window
    BvDialogContent(Modifier.padding(Bv.shape.shadowOffset).widthIn(max = 560.dp).fillMaxWidth(), title, icon, actions, body)
  }
}
