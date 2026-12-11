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
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.drawBehind
import androidx.compose.ui.geometry.CornerRadius
import androidx.compose.ui.geometry.Size
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.Path
import androidx.compose.ui.graphics.PathEffect
import androidx.compose.ui.graphics.drawscope.Stroke
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Compose twins of the v1 data parts: stat card (CSS `.bv-stat`), the four states (`data-bv-state`, `.bv-skeleton`, `.bv-empty`),
// the read-only note (`.bv-state--note`) and honest-data tags (`.bv-tag--demo|--ai`).

enum class BvTrend { Up, Down, Flat }

/** Whether the change is good, bad or neutral: independent of its direction (CSS `data-judgement`). */
enum class BvJudgement { Good, Bad, Neutral }

/** KPI tile (CSS `.bv-stat`): label, big value, optional delta with a trend glyph (never colour alone) and a verdict word. */
@Composable
fun BvStat(
  label: String,
  value: String,
  modifier: Modifier = Modifier,
  delta: String? = null,
  trend: BvTrend = BvTrend.Flat,
  judgement: BvJudgement = BvJudgement.Neutral,
  verdict: String? = null,
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = RoundedCornerShape(s.radiusLg)
  val tone =
    when (judgement) {
      BvJudgement.Good -> c.successInk
      BvJudgement.Bad -> c.dangerInk
      BvJudgement.Neutral -> c.muted
    }
  Column(
    modifier
      .background(
        c.panel,
        shape,
      ).border(BorderStroke(s.borderWidthSoft, c.softLine), shape)
      .padding(horizontal = 20.dp, vertical = 15.dp),
    verticalArrangement = Arrangement.spacedBy(2.dp),
  ) {
    Text(label, color = c.muted, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    Text(value, color = c.ink, fontFamily = Bv.fonts.display, fontWeight = FontWeight.ExtraBold, fontSize = 32.sp, lineHeight = 37.sp)
    if (delta != null) {
      Row(verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(6.dp)) {
        Canvas(Modifier.size(9.dp, 9.dp)) {
          when (trend) {
            BvTrend.Up ->
              drawPath(
                Path().apply {
                  moveTo(size.width / 2, 0f)
                  lineTo(size.width, size.height)
                  lineTo(0f, size.height)
                  close()
                },
                tone,
              )
            BvTrend.Down ->
              drawPath(
                Path().apply {
                  moveTo(0f, 0f)
                  lineTo(size.width, 0f)
                  lineTo(size.width / 2, size.height)
                  close()
                },
                tone,
              )
            BvTrend.Flat ->
              drawRoundRect(
                tone,
                topLeft =
                  androidx.compose.ui.geometry
                    .Offset(0f, size.height * .4f),
                size =
                  Size(
                    size.width,
                    size.height * .2f,
                  ),
              )
          }
        }
        Text(if (verdict == null) delta else "$delta · $verdict", color = tone, fontSize = 14.sp, fontWeight = FontWeight.Bold)
      }
    }
  }
}

enum class BvTagKind { Plain, Demo, Ai }

/** Neutral metadata chip (CSS `.bv-tag`); [BvTagKind.Demo] has a dashed outline (sample data), [BvTagKind.Ai] the blue tint (generated). */
@Composable
fun BvTag(
  text: String,
  modifier: Modifier = Modifier,
  kind: BvTagKind = BvTagKind.Plain,
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = RoundedCornerShape(s.radiusPill)
  val outline =
    if (kind == BvTagKind.Ai) {
      c.info
    } else if (kind == BvTagKind.Demo) {
      c.muted
    } else {
      c.softLine
    }
  val bg = if (kind == BvTagKind.Ai) c.infoSoft else Color.Transparent
  val base = modifier.background(bg, shape)
  val framed =
    if (kind == BvTagKind.Demo) {
      base.drawBehind {
        drawRoundRect(
          outline,
          cornerRadius = CornerRadius(size.height / 2),
          style = Stroke(1.5.dp.toPx(), pathEffect = PathEffect.dashPathEffect(floatArrayOf(6f, 5f))),
        )
      }
    } else {
      base.border(BorderStroke(s.borderWidthSoft, outline), shape)
    }
  Text(
    text,
    color = c.ink,
    fontSize = 13.sp,
    fontWeight = if (kind == BvTagKind.Ai) FontWeight.Bold else FontWeight.SemiBold,
    maxLines = 1,
    modifier = framed.padding(horizontal = 10.dp, vertical = 2.dp),
  )
}

/** Shimmering placeholder bar (CSS `.bv-skeleton`); pulses in place of the real content while it loads. */
@Composable
fun BvSkeleton(modifier: Modifier = Modifier) {
  val pulse by rememberInfiniteTransition(label = "bv-skeleton").animateFloat(
    initialValue = .55f,
    targetValue = 1f,
    animationSpec = infiniteRepeatable(tween(700, easing = LinearEasing), RepeatMode.Reverse),
    label = "bv-skeleton",
  )
  Column(modifier.alpha(pulse).background(Bv.colors.sunken, RoundedCornerShape(Bv.shape.radiusSm))) {}
}

/** Loading state: the shape of the real content as skeleton bars (state 1 of 4), announced as "Loading". */
@Composable
fun BvLoadingState(
  modifier: Modifier = Modifier,
  lines: Int = 3,
  description: String = "Loading",
) {
  Column(modifier.fillMaxWidth().semantics { contentDescription = description }, verticalArrangement = Arrangement.spacedBy(10.dp)) {
    BvSkeleton(Modifier.fillMaxWidth(.45f).height(22.dp))
    repeat(lines) { i -> BvSkeleton(Modifier.fillMaxWidth(if (i == lines - 1) .6f else 1f).height(14.dp)) }
  }
}

/** Error state (state 3 of 4): what happened, that the data is safe, a retry and a reference to quote (CSS `data-bv-state="error"`). */
@Composable
fun BvErrorState(
  title: String,
  modifier: Modifier = Modifier,
  text: String? = null,
  reference: String? = null,
  retry: (@Composable () -> Unit)? = null,
) {
  BvEmpty(
    title,
    modifier,
    text = text,
    action = {
      Column(horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(8.dp)) {
        retry?.invoke()
        if (reference != null) Text("Reference: $reference", color = Bv.colors.muted, fontSize = 14.sp)
      }
    },
  )
}

/** No-access state (state 4 of 4): why, and who can grant it (CSS `data-bv-state="noaccess"`). */
@Composable
fun BvNoAccessState(
  title: String,
  modifier: Modifier = Modifier,
  text: String? = null,
  who: String? = null,
) {
  BvEmpty(
    title,
    modifier,
    text = text,
    action =
      if (who ==
        null
      ) {
        null
      } else {
        ({ Text(who, color = Bv.colors.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold) })
      },
  )
}

/** One-line note above read-only content (CSS `.bv-state--note`): why it cannot be edited and who to ask. */
@Composable
fun BvReadOnlyNote(
  text: String,
  modifier: Modifier = Modifier,
  who: String? = null,
) {
  val c = Bv.colors
  val shape = RoundedCornerShape(Bv.shape.radiusBase)
  Row(
    modifier
      .fillMaxWidth()
      .background(
        c.sunken,
        shape,
      ).border(BorderStroke(Bv.shape.borderWidthSoft, c.softLine), shape)
      .padding(horizontal = 14.dp, vertical = 8.dp),
    horizontalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    Text(text, color = c.ink, fontSize = 15.sp, fontWeight = FontWeight.SemiBold)
    if (who != null) Text(who, color = c.muted, fontSize = 15.sp)
  }
}
