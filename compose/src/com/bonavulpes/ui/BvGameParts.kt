package com.bonavulpes.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.selection.selectable
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.semantics.stateDescription
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Twins of src/app.css 0.5: choice cards, leaderboard row, podium, number stepper.

/** Radio choice tile (CSS `.bv-choice`): accent outline + filled dot when [selected]. */
@Composable
fun BvChoice(
  title: String,
  selected: Boolean,
  onSelect: () -> Unit,
  modifier: Modifier = Modifier,
  hint: String? = null,
  enabled: Boolean = true,
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = RoundedCornerShape(s.radiusBase)
  Row(
    modifier
      .fillMaxWidth()
      .clip(shape)
      .background(if (enabled) c.panel else c.sunken, shape)
      .border(BorderStroke(if (selected) s.borderWidth + 1.dp else s.borderWidth, if (selected) c.accent else c.softLine), shape)
      .selectable(selected, enabled = enabled, role = Role.RadioButton, onClick = onSelect)
      .defaultMinSize(minHeight = s.control)
      .padding(horizontal = 16.dp, vertical = 12.dp),
    horizontalArrangement = Arrangement.spacedBy(12.dp),
  ) {
    Box(
      Modifier
        .padding(top = 2.dp)
        .size(20.dp)
        .border(BorderStroke(s.borderWidth, c.edge), CircleShape)
        .padding(4.dp),
    ) {
      if (selected) Box(Modifier.size(12.dp).background(c.accent, CircleShape))
    }
    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
      Text(title, color = if (enabled) c.ink else c.muted, fontWeight = FontWeight.Bold, fontSize = 16.sp)
      if (hint != null) Text(hint, color = c.muted, fontSize = 14.sp)
    }
  }
}

/** Leaderboard row (CSS `.bv-rank > li`): medal position for the top 3, avatar slot, name, score; [current] = you. */
@Composable
fun BvRankRow(
  position: Int,
  name: String,
  score: String,
  modifier: Modifier = Modifier,
  current: Boolean = false,
  avatar: (@Composable () -> Unit)? = null,
) {
  val c = Bv.colors
  val m =
    when (position) {
      1 -> c.gold
      2 -> c.silver
      3 -> c.bronze
      else -> null
    }
  Row(
    modifier
      .fillMaxWidth()
      .background(if (current) c.hoverStrong else Color.Transparent)
      .defaultMinSize(minHeight = Bv.shape.control + 8.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    Box(Modifier.width(4.dp).height(Bv.shape.control + 8.dp).background(if (current) c.accent else Color.Transparent))
    Row(
      Modifier.weight(1f).padding(start = 12.dp, end = 16.dp, top = 6.dp, bottom = 6.dp),
      horizontalArrangement = Arrangement.spacedBy(12.dp),
      verticalAlignment = Alignment.CenterVertically,
    ) {
      Box(
        Modifier
          .size(32.dp)
          .then(
            if (m !=
              null
            ) {
              Modifier.background(m, CircleShape).border(BorderStroke(Bv.shape.borderWidthSoft, c.edge), CircleShape)
            } else {
              Modifier
            },
          ),
        contentAlignment = Alignment.Center,
      ) {
        Text("$position", color = if (m != null) c.onMedal else c.muted, fontFamily = Bv.fonts.display, fontWeight = FontWeight.Bold)
      }
      avatar?.invoke()
      Text(name, Modifier.weight(1f), color = c.ink, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
      Text(score, color = c.ink, fontFamily = Bv.fonts.display, fontWeight = FontWeight.Bold)
    }
  }
}

/** One podium entry; pass the top 3 in rank order to [BvPodium]. */
data class BvPodiumEntry(
  val name: String,
  val score: String,
  val initials: String,
)

/** Podium (CSS `.bv-podium`): shown 2nd, 1st, 3rd on medal-coloured steps. */
@Composable
fun BvPodium(
  top: List<BvPodiumEntry>,
  modifier: Modifier = Modifier,
) {
  val c = Bv.colors
  val order = listOf(1, 0, 2).filter { it < top.size }
  Row(modifier.fillMaxWidth(), horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.Bottom) {
    for (i in order) {
      val e = top[i]
      val (color, h) =
        when (i) {
          0 -> c.gold to 88.dp
          1 -> c.silver to 68.dp
          else -> c.bronze to 56.dp
        }
      Column(Modifier.weight(1f), horizontalAlignment = Alignment.CenterHorizontally, verticalArrangement = Arrangement.spacedBy(4.dp)) {
        BvAvatar(e.initials, size = if (i == 0) BvAvatarSize.Large else BvAvatarSize.Default)
        Text(e.name, color = c.ink, fontWeight = FontWeight.Bold, maxLines = 1, overflow = TextOverflow.Ellipsis)
        Text(e.score, color = c.muted, fontSize = 14.sp)
        val shape = RoundedCornerShape(topStart = Bv.shape.radiusBase, topEnd = Bv.shape.radiusBase)
        Box(
          Modifier
            .fillMaxWidth()
            .height(h)
            .background(color, shape)
            .border(BorderStroke(Bv.shape.borderWidth, c.edge), shape),
          contentAlignment = Alignment.TopCenter,
        ) {
          Text(
            "${i + 1}",
            Modifier.padding(top = 6.dp),
            color = c.onMedal,
            fontFamily = Bv.fonts.display,
            fontWeight = FontWeight.Bold,
            fontSize = 26.sp,
          )
        }
      }
    }
  }
}

/** Number stepper (CSS `.bv-stepper`): − value + joined; the buttons disable at [min] / [max]. */
@Composable
fun BvStepper(
  value: Int,
  onValueChange: (Int) -> Unit,
  modifier: Modifier = Modifier,
  min: Int = Int.MIN_VALUE,
  max: Int = Int.MAX_VALUE,
  decreaseLabel: String = "Fewer",
  increaseLabel: String = "More",
) {
  val c = Bv.colors
  val s = Bv.shape
  val shape = RoundedCornerShape(s.radiusBase)
  Row(
    modifier.clip(shape).border(BorderStroke(s.borderWidth, c.edge), shape).background(c.panel),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    StepButton("−", decreaseLabel, value > min) { onValueChange(value - 1) }
    Box(Modifier.defaultMinSize(minWidth = 56.dp).padding(horizontal = 8.dp), contentAlignment = Alignment.Center) {
      Text(
        "$value",
        Modifier.semantics { stateDescription = "$value" },
        color = c.ink,
        fontFamily = Bv.fonts.display,
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
      )
    }
    StepButton("+", increaseLabel, value < max) { onValueChange(value + 1) }
  }
}

@Composable
private fun StepButton(
  glyph: String,
  label: String,
  enabled: Boolean,
  onClick: () -> Unit,
) {
  val c = Bv.colors
  Box(
    Modifier
      .size(Bv.shape.control)
      .background(if (enabled) c.sunken else c.disabledSurface)
      .clickable(enabled = enabled, role = Role.Button, onClick = onClick)
      .semantics { contentDescription = label },
    contentAlignment = Alignment.Center,
  ) {
    Text(glyph, color = if (enabled) c.ink else c.muted, fontWeight = FontWeight.Bold, fontSize = 22.sp)
  }
}
