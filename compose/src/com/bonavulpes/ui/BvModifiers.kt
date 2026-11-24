package com.bonavulpes.ui

import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Shape
import androidx.compose.ui.graphics.drawOutline
import androidx.compose.ui.graphics.drawscope.translate
import androidx.compose.ui.unit.Dp

/** The kit's hard offset shadow: the same outline, no blur, shifted down-right. */
fun Modifier.bvShadow(
  offset: Dp,
  shape: Shape,
  color: Color,
): Modifier =
  if (offset.value <= 0f) {
    this
  } else {
    drawBehind {
      val o = offset.toPx()
      translate(o, o) { drawOutline(shape.createOutline(size, layoutDirection, this@drawBehind), color) }
    }
  }
