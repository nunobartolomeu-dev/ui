package com.bonavulpes.ui

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.Canvas
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.clickable
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.ColumnScope
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.RowScope
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.WindowInsets
import androidx.compose.foundation.layout.defaultMinSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.navigationBars
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.layout.windowInsetsPadding
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.ExperimentalMaterial3Api
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.ModalBottomSheet
import androidx.compose.material3.Text
import androidx.compose.material3.rememberModalBottomSheetState
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.geometry.Offset
import androidx.compose.ui.graphics.StrokeCap
import androidx.compose.ui.semantics.Role
import androidx.compose.ui.semantics.contentDescription
import androidx.compose.ui.semantics.heading
import androidx.compose.ui.semantics.semantics
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp

// Twins of src/app.css: avatar, page header, empty state, error line, "or" divider, settings row, sheet.

enum class BvAvatarSize(
  val size: Dp,
) {
  Small(32.dp),
  Default(40.dp),
  Large(64.dp),
}

/** Round avatar (CSS `.bv-avatar`): initials on the soft accent, or [image] (e.g. an AsyncImage filling the circle). */
@Composable
fun BvAvatar(
  initials: String,
  modifier: Modifier = Modifier,
  size: BvAvatarSize = BvAvatarSize.Default,
  description: String? = null,
  image: (@Composable () -> Unit)? = null,
) {
  val c = Bv.colors
  Box(
    modifier
      .size(size.size)
      .clip(CircleShape)
      .background(c.accentSoft, CircleShape)
      .border(BorderStroke(Bv.shape.borderWidthSoft, c.edge), CircleShape)
      .then(if (description != null) Modifier.semantics { contentDescription = description } else Modifier),
    contentAlignment = Alignment.Center,
  ) {
    if (image != null) {
      image()
    } else {
      Text(
        initials.take(2).uppercase(),
        color = c.ink,
        fontFamily = Bv.fonts.display,
        fontWeight = FontWeight.ExtraBold,
        fontSize = (size.size.value * .4f).sp,
        maxLines = 1,
      )
    }
  }
}

/** Back chevron drawn in the content colour (no icon dependency). */
@Composable
fun BvBackIcon(modifier: Modifier = Modifier) {
  val color = LocalContentColor.current
  Canvas(modifier.size(20.dp)) {
    val w = size.width
    val sw = w * .14f
    drawLine(color, Offset(w * .62f, w * .2f), Offset(w * .32f, w * .5f), sw, StrokeCap.Round)
    drawLine(color, Offset(w * .32f, w * .5f), Offset(w * .62f, w * .8f), sw, StrokeCap.Round)
  }
}

/** Page header (CSS `.bv-page-head`): optional back button, title + subtitle, trailing actions. */
@Composable
fun BvPageHead(
  title: String,
  modifier: Modifier = Modifier,
  subtitle: String? = null,
  onBack: (() -> Unit)? = null,
  backLabel: String = "Back",
  leading: (@Composable () -> Unit)? = null,
  actions: @Composable RowScope.() -> Unit = {},
) {
  Row(
    modifier.fillMaxWidth().padding(vertical = 12.dp),
    horizontalArrangement = Arrangement.spacedBy(12.dp),
    verticalAlignment = Alignment.CenterVertically,
  ) {
    if (onBack != null) {
      Box(
        Modifier
          .size(Bv.shape.control)
          .clip(RoundedCornerShape(Bv.shape.radiusBase))
          .clickable(role = Role.Button, onClick = onBack)
          .semantics { contentDescription = backLabel },
        contentAlignment = Alignment.Center,
      ) { CompositionLocalProvider(LocalContentColor provides Bv.colors.ink) { BvBackIcon() } }
    }
    leading?.invoke()
    Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
      Text(
        title,
        color = Bv.colors.ink,
        fontFamily = Bv.fonts.display,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 24.sp,
        lineHeight = 28.sp,
        maxLines = 2,
        overflow = TextOverflow.Ellipsis,
        modifier = Modifier.semantics { heading() },
      )
      if (subtitle != null) Text(subtitle, color = Bv.colors.muted, fontSize = 14.sp, maxLines = 1, overflow = TextOverflow.Ellipsis)
    }
    Row(horizontalArrangement = Arrangement.spacedBy(8.dp), verticalAlignment = Alignment.CenterVertically, content = actions)
  }
}

/** Empty state (CSS `.bv-empty`): icon in a sunken circle, title, hint, optional action. */
@Composable
fun BvEmpty(
  title: String,
  modifier: Modifier = Modifier,
  text: String? = null,
  icon: (@Composable () -> Unit)? = null,
  action: (@Composable () -> Unit)? = null,
) {
  val c = Bv.colors
  Column(
    modifier.fillMaxWidth().padding(horizontal = 20.dp, vertical = 32.dp),
    horizontalAlignment = Alignment.CenterHorizontally,
    verticalArrangement = Arrangement.spacedBy(8.dp),
  ) {
    if (icon != null) {
      Box(Modifier.size(72.dp).background(c.sunken, CircleShape), contentAlignment = Alignment.Center) {
        CompositionLocalProvider(LocalContentColor provides c.ink) { icon() }
      }
      Spacer(Modifier.height(4.dp))
    }
    Text(
      title,
      color = c.ink,
      fontFamily = Bv.fonts.display,
      fontWeight = FontWeight.ExtraBold,
      fontSize = 18.sp,
      textAlign = TextAlign.Center,
    )
    if (text != null) Text(text, color = c.muted, fontSize = 16.sp, textAlign = TextAlign.Center, modifier = Modifier.width(300.dp))
    if (action != null) {
      Spacer(Modifier.height(8.dp))
      action()
    }
  }
}

/** Error line under a field or above a form (CSS `.bv-error-text`). */
@Composable
fun BvErrorText(
  text: String,
  modifier: Modifier = Modifier,
) {
  Text(text, modifier, color = Bv.colors.dangerInk, fontSize = 14.sp, fontWeight = FontWeight.SemiBold)
}

/** Labelled rule, e.g. "or" between a provider button and the email form (CSS `.bv-divider`). */
@Composable
fun BvDivider(
  label: String,
  modifier: Modifier = Modifier,
) {
  val c = Bv.colors
  Row(modifier.fillMaxWidth(), verticalAlignment = Alignment.CenterVertically, horizontalArrangement = Arrangement.spacedBy(12.dp)) {
    HorizontalDivider(Modifier.weight(1f), thickness = Bv.shape.borderWidthSoft, color = c.softLine)
    Text(label, color = c.muted, fontSize = 14.sp, fontWeight = FontWeight.Bold)
    HorizontalDivider(Modifier.weight(1f), thickness = Bv.shape.borderWidthSoft, color = c.softLine)
  }
}

/** A group of settings rows (CSS `.bv-settings__title` + `.bv-settings__group`). Put [BvSettingRow]s inside. */
@Composable
fun BvSettingsGroup(
  title: String?,
  modifier: Modifier = Modifier,
  content: @Composable ColumnScope.() -> Unit,
) {
  val c = Bv.colors
  val shape = RoundedCornerShape(Bv.shape.radiusLg)
  Column(modifier.fillMaxWidth(), verticalArrangement = Arrangement.spacedBy(8.dp)) {
    if (title !=
      null
    ) {
      Text(
        title,
        color = c.muted,
        fontSize = 14.sp,
        fontWeight = FontWeight.ExtraBold,
        modifier =
          Modifier
            .padding(
              horizontal = 4.dp,
            ).semantics {
              heading()
            },
      )
    }
    Column(
      Modifier
        .fillMaxWidth()
        .clip(shape)
        .background(c.panel, shape)
        .border(BorderStroke(Bv.shape.borderWidthSoft, c.softLine), shape),
      content = content,
    )
  }
}

/** Settings row (CSS `.bv-setting`): label + hint on the start side, any control at the end; [onClick] makes the row pressable. */
@Composable
fun BvSettingRow(
  label: String,
  modifier: Modifier = Modifier,
  hint: String? = null,
  first: Boolean = false,
  danger: Boolean = false,
  onClick: (() -> Unit)? = null,
  leading: (@Composable () -> Unit)? = null,
  control: (@Composable () -> Unit)? = null,
) {
  val c = Bv.colors
  Column(modifier.fillMaxWidth()) {
    if (!first) HorizontalDivider(thickness = Bv.shape.borderWidthSoft, color = c.softLine)
    Row(
      Modifier
        .fillMaxWidth()
        .then(if (onClick != null) Modifier.clickable(role = Role.Button, onClick = onClick) else Modifier)
        .defaultMinSize(minHeight = Bv.shape.control + 16.dp)
        .padding(horizontal = 16.dp, vertical = 10.dp),
      verticalAlignment = Alignment.CenterVertically,
      horizontalArrangement = Arrangement.spacedBy(12.dp),
    ) {
      leading?.invoke()
      Column(Modifier.weight(1f), verticalArrangement = Arrangement.spacedBy(2.dp)) {
        Text(label, color = if (danger) c.dangerInk else c.ink, fontWeight = FontWeight.Bold, fontSize = 16.sp)
        if (hint != null) Text(hint, color = c.muted, fontSize = 14.sp)
      }
      control?.invoke()
    }
  }
}

/** Sheet content (CSS `.bv-sheet` > `.bv-dialog__head/body/foot`): accent head with the title, body, optional foot row. */
@Composable
fun BvSheetContent(
  title: String,
  modifier: Modifier = Modifier,
  foot: (@Composable RowScope.() -> Unit)? = null,
  body: @Composable ColumnScope.() -> Unit,
) {
  val c = Bv.colors
  Column(modifier.fillMaxWidth().background(c.panel)) {
    Column(Modifier.fillMaxWidth().background(c.accent)) {
      Box(
        Modifier
          .align(
            Alignment.CenterHorizontally,
          ).padding(top = 8.dp)
          .size(40.dp, 5.dp)
          .background(c.onAccent.copy(alpha = .45f), CircleShape),
      )
      Text(
        title,
        color = c.onAccent,
        fontFamily = Bv.fonts.display,
        fontWeight = FontWeight.ExtraBold,
        fontSize = 18.sp,
        modifier = Modifier.padding(start = 18.dp, end = 18.dp, top = 8.dp, bottom = 12.dp).semantics { heading() },
      )
      HorizontalDivider(thickness = Bv.shape.borderWidth, color = c.line)
    }
    Column(Modifier.fillMaxWidth().padding(20.dp), verticalArrangement = Arrangement.spacedBy(12.dp), content = body)
    if (foot != null) {
      HorizontalDivider(thickness = Bv.shape.borderWidthSoft, color = c.softLine)
      Row(
        Modifier.fillMaxWidth().windowInsetsPadding(WindowInsets.navigationBars).padding(16.dp),
        horizontalArrangement = Arrangement.spacedBy(8.dp, Alignment.End),
        content = foot,
      )
    }
  }
}

/** Bottom sheet (CSS `.bv-sheet` on phones): Material's ModalBottomSheet with the kit head/body/foot and scrim; tap outside closes. */
@OptIn(ExperimentalMaterial3Api::class)
@Composable
fun BvSheet(
  title: String,
  onDismiss: () -> Unit,
  foot: (@Composable RowScope.() -> Unit)? = null,
  body: @Composable ColumnScope.() -> Unit,
) {
  val c = Bv.colors
  ModalBottomSheet(
    onDismissRequest = onDismiss,
    sheetState = rememberModalBottomSheetState(skipPartiallyExpanded = true),
    shape = RoundedCornerShape(topStart = Bv.shape.radiusLg, topEnd = Bv.shape.radiusLg),
    containerColor = c.panel,
    scrimColor = c.scrim,
    dragHandle = null,
  ) {
    BvSheetContent(title, foot = foot, body = body)
  }
}
