package com.bonavulpes.ui

import androidx.compose.animation.core.Spring
import androidx.compose.animation.core.animateDpAsState
import androidx.compose.animation.core.spring
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.hoverable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsFocusedAsState
import androidx.compose.foundation.interaction.collectIsHoveredAsState
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.offset
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.selection.toggleable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.Slider
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.unit.dp

/** Pill switch (CSS `.bv-switch`): green when on, outlined knob that springs across. */
@Composable
fun BvSwitch(
  checked: Boolean,
  onCheckedChange: (Boolean) -> Unit,
  modifier: Modifier = Modifier,
  enabled: Boolean = true,
) {
  val c = Bv.colors
  val s = Bv.shape
  val source = remember { MutableInteractionSource() }
  val hovered by source.collectIsHoveredAsState()
  val focused by source.collectIsFocusedAsState()
  val pill = RoundedCornerShape(s.radiusPill)
  val track =
    when {
      !enabled -> c.sunken
      checked -> c.switchOn
      hovered -> c.switchTrackHover
      else -> c.switchTrack
    }
  val knob =
    when {
      !enabled -> c.disabled
      checked -> c.switchKnobOn
      else -> c.switchKnob
    }
  val edge = if (enabled) c.edge else c.softLine
  val x by animateDpAsState(
    if (checked) 20.8.dp else 0.dp,
    spring(dampingRatio = .6f, stiffness = Spring.StiffnessMedium),
    label = "bvSwitch",
  )
  Box(
    modifier
      .size(46.4.dp, 25.6.dp)
      .bvShadow(if (enabled) s.shadowOffset * 2 / 3 else 0.dp, pill, c.shadowColor)
      .background(track, pill)
      .border(BorderStroke(s.borderWidth, edge), pill)
      .then(if (focused) Modifier.border(BorderStroke(s.borderWidth + 1.dp, c.focus), pill) else Modifier)
      .hoverable(source, enabled)
      .toggleable(checked, source, indication = null, enabled = enabled, role = Role.Switch, onValueChange = onCheckedChange),
  ) {
    Box(
      Modifier
        .align(Alignment.CenterStart)
        .offset(x = 2.dp + x)
        .size(17.6.dp)
        .background(knob, CircleShape)
        .border(BorderStroke(s.borderWidth, edge), CircleShape),
    )
  }
}

/** Slider with an orange fill (CSS `input[type=range]`): outlined pill track, outlined round thumb with a small shadow. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BvSlider(
  value: Float,
  onValueChange: (Float) -> Unit,
  modifier: Modifier = Modifier,
  enabled: Boolean = true,
  valueRange: ClosedFloatingPointRange<Float> = 0f..1f,
  steps: Int = 0,
  onValueChangeFinished: (() -> Unit)? = null,
) {
  val c = Bv.colors
  val s = Bv.shape
  val fill = if (enabled) c.accent else c.disabled
  val edge = if (enabled) c.edge else c.softLine
  Slider(
    value = value,
    onValueChange = onValueChange,
    modifier = modifier.fillMaxWidth().height(28.dp),
    enabled = enabled,
    valueRange = valueRange,
    steps = steps,
    onValueChangeFinished = onValueChangeFinished,
    thumb = {
      val pill = CircleShape
      Box(
        Modifier
          .size(22.dp)
          .bvShadow(if (enabled) s.shadowOffset * 2 / 3 else 0.dp, pill, c.shadowColor)
          .background(fill, pill)
          .border(BorderStroke(s.borderWidth, edge), pill),
      )
    },
    track = { state ->
      val span = state.valueRange.endInclusive - state.valueRange.start
      val fraction = if (span == 0f) 0f else ((state.value - state.valueRange.start) / span).coerceIn(0f, 1f)
      val pill = RoundedCornerShape(s.radiusPill)
      Box(
        Modifier
          .fillMaxWidth()
          .height(10.dp)
          .background(c.sunken, pill)
          .border(BorderStroke(s.borderWidth, edge), pill),
      ) {
        Box(
          Modifier
            .padding(s.borderWidth)
            .fillMaxWidth(fraction)
            .fillMaxHeight()
            .background(fill, pill),
        )
      }
    },
  )
}
