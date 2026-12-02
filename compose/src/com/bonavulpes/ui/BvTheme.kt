package com.bonavulpes.ui

import androidx.compose.foundation.isSystemInDarkTheme
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material3.LocalContentColor
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Shapes
import androidx.compose.material3.Typography
import androidx.compose.material3.darkColorScheme
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.runtime.CompositionLocalProvider
import androidx.compose.runtime.ReadOnlyComposable
import androidx.compose.runtime.staticCompositionLocalOf
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.font.FontWeight

/** The two font roles. Display (Fredoka) is for titles, buttons and big numbers; body stays the system font. */
class BvFonts(
  val display: FontFamily = FontFamily.Default,
  val body: FontFamily = FontFamily.Default,
)

val LocalBvColors = staticCompositionLocalOf { BvLightColors }
val LocalBvShape = staticCompositionLocalOf { BvShape() }
val LocalBvFonts = staticCompositionLocalOf { BvFonts() }

/** Read the current tokens: `Bv.colors.accent`, `Bv.shape.radiusBase`, `Bv.fonts.display`. */
object Bv {
  val colors: BvColors
    @Composable @ReadOnlyComposable
    get() = LocalBvColors.current
  val shape: BvShape
    @Composable @ReadOnlyComposable
    get() = LocalBvShape.current
  val fonts: BvFonts
    @Composable @ReadOnlyComposable
    get() = LocalBvFonts.current
}

/**
 * Bona Vulpes theme: provides the tokens (light/dark follow the system unless [dark] is given) and maps them onto
 * MaterialTheme so stock Material components pick up the look too.
 * Fonts: Fredoka is not bundled in the sources (compose resources belong to the app). Load `compose/fonts/Fredoka.ttf`
 * as a font resource and pass it in [fonts]; without it the system font is used. It is a variable font (300-700):
 * register one Font per weight with `variationSettings = FontVariation.Settings(FontVariation.weight(600 or 700))`,
 * or every weight renders at the default (thin) instance. Kit components use SemiBold/Bold only (700 is the max).
 */
@Composable
fun BvTheme(
  dark: Boolean = isSystemInDarkTheme(),
  shape: BvShape = BvShape(),
  fonts: BvFonts = BvFonts(),
  colors: BvColors = if (dark) BvDarkColors else BvLightColors,
  content: @Composable () -> Unit,
) {
  val scheme =
    (if (dark) darkColorScheme() else lightColorScheme()).copy(
      primary = colors.accent,
      onPrimary = colors.onAccent,
      primaryContainer = colors.accentSoft,
      onPrimaryContainer = colors.ink,
      secondary = colors.accent,
      onSecondary = colors.onAccent,
      secondaryContainer = colors.hoverStrong,
      onSecondaryContainer = colors.ink,
      tertiary = colors.info,
      onTertiary = colors.onStatus,
      background = colors.bg,
      onBackground = colors.ink,
      surface = colors.panel,
      onSurface = colors.ink,
      surfaceVariant = colors.sunken,
      onSurfaceVariant = colors.muted,
      surfaceContainerLowest = colors.bg,
      surfaceContainerLow = colors.panel,
      surfaceContainer = colors.panel,
      surfaceContainerHigh = colors.raised,
      surfaceContainerHighest = colors.sunken,
      outline = colors.edge,
      outlineVariant = colors.softLine,
      error = colors.danger,
      onError = colors.onStatus,
      errorContainer = colors.dangerSoft,
      onErrorContainer = colors.dangerInk,
    )
  val shapes =
    Shapes(
      extraSmall = RoundedCornerShape(shape.radiusXs),
      small = RoundedCornerShape(shape.radiusSm),
      medium = RoundedCornerShape(shape.radiusBase),
      large = RoundedCornerShape(shape.radiusLg),
      extraLarge = RoundedCornerShape(shape.radiusLg * 4 / 3),
    )
  val base = Typography()

  fun TextStyle.display() = copy(fontFamily = fonts.display, fontWeight = FontWeight.SemiBold)

  fun TextStyle.body() = copy(fontFamily = fonts.body)
  val typography =
    Typography(
      displayLarge = base.displayLarge.display(),
      displayMedium = base.displayMedium.display(),
      displaySmall = base.displaySmall.display(),
      headlineLarge = base.headlineLarge.display(),
      headlineMedium = base.headlineMedium.display(),
      headlineSmall = base.headlineSmall.display(),
      titleLarge = base.titleLarge.display(),
      titleMedium = base.titleMedium.display(),
      titleSmall = base.titleSmall.display(),
      bodyLarge = base.bodyLarge.body(),
      bodyMedium = base.bodyMedium.body(),
      bodySmall = base.bodySmall.body(),
      labelLarge = base.labelLarge.body().copy(fontWeight = FontWeight.Bold),
      labelMedium = base.labelMedium.body(),
      labelSmall = base.labelSmall.body(),
    )
  CompositionLocalProvider(LocalBvColors provides colors, LocalBvShape provides shape, LocalBvFonts provides fonts) {
    MaterialTheme(colorScheme = scheme, shapes = shapes, typography = typography) {
      CompositionLocalProvider(LocalContentColor provides colors.ink, content = content)
    }
  }
}
