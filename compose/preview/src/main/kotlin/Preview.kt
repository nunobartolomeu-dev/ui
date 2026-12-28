import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.ImageComposeScene
import androidx.compose.ui.Modifier
import androidx.compose.ui.text.font.FontFamily
import androidx.compose.ui.text.platform.Font
import androidx.compose.ui.unit.Density
import androidx.compose.ui.unit.dp
import com.bonavulpes.ui.Bv
import com.bonavulpes.ui.BvAvatar
import com.bonavulpes.ui.BvAvatarSize
import com.bonavulpes.ui.BvBadge
import com.bonavulpes.ui.BvBadgeColor
import com.bonavulpes.ui.BvButton
import com.bonavulpes.ui.BvButtonStyle
import com.bonavulpes.ui.BvCard
import com.bonavulpes.ui.BvChip
import com.bonavulpes.ui.BvChoice
import com.bonavulpes.ui.BvDialogContent
import com.bonavulpes.ui.BvDivider
import com.bonavulpes.ui.BvDot
import com.bonavulpes.ui.BvEmpty
import com.bonavulpes.ui.BvErrorState
import com.bonavulpes.ui.BvErrorText
import com.bonavulpes.ui.BvFonts
import com.bonavulpes.ui.BvGoogleButton
import com.bonavulpes.ui.BvJudgement
import com.bonavulpes.ui.BvLanguage
import com.bonavulpes.ui.BvLanguagePicker
import com.bonavulpes.ui.BvLoadingState
import com.bonavulpes.ui.BvNoAccessState
import com.bonavulpes.ui.BvPageHead
import com.bonavulpes.ui.BvPanel
import com.bonavulpes.ui.BvPodium
import com.bonavulpes.ui.BvPodiumEntry
import com.bonavulpes.ui.BvProgress
import com.bonavulpes.ui.BvProvider
import com.bonavulpes.ui.BvProviderButton
import com.bonavulpes.ui.BvRadioDot
import com.bonavulpes.ui.BvRankRow
import com.bonavulpes.ui.BvReadOnlyNote
import com.bonavulpes.ui.BvSeg
import com.bonavulpes.ui.BvSegOption
import com.bonavulpes.ui.BvSettingRow
import com.bonavulpes.ui.BvSettingsGroup
import com.bonavulpes.ui.BvSheetContent
import com.bonavulpes.ui.BvSlider
import com.bonavulpes.ui.BvSpinner
import com.bonavulpes.ui.BvStat
import com.bonavulpes.ui.BvStepper
import com.bonavulpes.ui.BvSwatch
import com.bonavulpes.ui.BvSwitch
import com.bonavulpes.ui.BvTag
import com.bonavulpes.ui.BvTagKind
import com.bonavulpes.ui.BvTextField
import com.bonavulpes.ui.BvTheme
import com.bonavulpes.ui.BvTile
import com.bonavulpes.ui.BvToolButton
import com.bonavulpes.ui.BvTrend
import org.jetbrains.skia.EncodedImageFormat
import java.io.File

@Composable
private fun Gallery(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    var on by remember { mutableStateOf(true) }
    var off by remember { mutableStateOf(false) }
    Column(Modifier.fillMaxSize().background(Bv.colors.bg).padding(28.dp), verticalArrangement = Arrangement.spacedBy(22.dp)) {
      Text("Bona Vulpes UI for Compose", style = MaterialTheme.typography.headlineMedium)
      Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        BvButton(onClick = {}, style = BvButtonStyle.Primary) { Text("Primary") }
        BvButton(onClick = {}) { Text("Default") }
        BvButton(onClick = {}, style = BvButtonStyle.Ghost) { Text("Ghost") }
        BvButton(onClick = {}, small = true) { Text("Small") }
        BvButton(onClick = {}, style = BvButtonStyle.Primary, small = true) { Text("Small") }
        BvButton(onClick = {}, enabled = false) { Text("Disabled") }
      }
      Row(horizontalArrangement = Arrangement.spacedBy(10.dp)) {
        BvBadge("Done")
        BvBadge("New", color = BvBadgeColor.Accent)
        BvBadge("Careful", color = BvBadgeColor.Warning)
        BvBadge("Error", color = BvBadgeColor.Danger)
        BvBadge("Info", color = BvBadgeColor.Info)
      }
      Row(horizontalArrangement = Arrangement.spacedBy(14.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        BvSwatch(
          androidx.compose.ui.graphics
            .Color(0xFFE63946),
          "Red",
          selected = true,
          onClick = {},
        )
        BvSwatch(
          androidx.compose.ui.graphics
            .Color(0xFF2A9D8F),
          "Teal",
          selected = false,
          onClick = {},
        )
        BvSwatch(
          androidx.compose.ui.graphics
            .Color(0xFF8E44ad),
          "Purple",
          selected = false,
          onClick = {},
          square = true,
        )
        BvSwatch(
          androidx.compose.ui.graphics
            .Color(0xFF6C757D),
          "Grey",
          selected = false,
          onClick = {},
          locked = true,
        )
        BvDot(
          androidx.compose.ui.graphics
            .Color(0xFFE63946),
        )
        Text("Rita")
      }
      Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        BvSwitch(on, { on = it })
        BvSwitch(off, { off = it })
        BvSwitch(true, {}, enabled = false)
        BvLanguagePicker(
          listOf(BvLanguage("pt", "Português"), BvLanguage("en", "English", "gb"), BvLanguage("es", "Español")),
          "pt",
          {},
          "Idioma",
        )
        Column(Modifier.width(220.dp)) {
          var v by remember { mutableStateOf(.6f) }
          BvSlider(v, { v = it })
        }
        Column(Modifier.width(140.dp)) { BvSlider(.25f, {}, enabled = false) }
      }
      Row(horizontalArrangement = Arrangement.spacedBy(20.dp)) {
        BvCard(Modifier.width(250.dp)) {
          Text("Plain card", style = MaterialTheme.typography.titleMedium)
          Text("Soft outline, large radius.", style = MaterialTheme.typography.bodyMedium)
        }
        BvCard(Modifier.width(250.dp), onClick = {}) {
          Text("Interactive card", style = MaterialTheme.typography.titleMedium)
          Text("Outline and hard shadow.", style = MaterialTheme.typography.bodyMedium)
        }
      }
    }
  }
}

@Composable
private fun Parts(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    Row(Modifier.fillMaxSize().background(Bv.colors.bg).padding(24.dp), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
      Column(Modifier.width(380.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        BvPageHead("Grandma's soups", subtitle = "24 recipes, 3 cooks", onBack = {}) {
          BvButton(onClick = {}, style = BvButtonStyle.Primary, small = true) { Text("Add") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(12.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
          BvAvatar("RO", size = BvAvatarSize.Small)
          BvAvatar("N")
          BvAvatar("JS", size = BvAvatarSize.Large)
        }
        BvCard {
          BvEmpty("No recipes yet", text = "Add the first one, or import a photo of a card.", action = {
            BvButton(onClick = {}, style = BvButtonStyle.Primary) { Text("Add recipe") }
          })
        }
        BvDivider("or")
        BvErrorText("Enter a full email, like rita@example.com.")
      }
      Column(Modifier.width(380.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
        BvSettingsGroup("Notifications") {
          BvSettingRow("New recipes", hint = "When someone adds to a book you follow.", first = true) { BvSwitch(true, {}) }
          BvSettingRow("Messages") { BvSwitch(false, {}) }
          BvSettingRow("Rita Oliveira", hint = "rita@example.com", onClick = {}, leading = { BvAvatar("RO") })
          BvSettingRow("Sign out", danger = true, onClick = {})
        }
      }
      Column(Modifier.width(380.dp)) {
        BvSheetContent("Filters", foot = {
          BvButton(onClick = {}) { Text("Reset") }
          BvButton(onClick = {}, style = BvButtonStyle.Primary) { Text("Show 24") }
        }) {
          BvSettingRow("Only with photos", first = true) { BvSwitch(true, {}) }
          BvSettingRow("Vegetarian") { BvSwitch(false, {}) }
        }
      }
    }
  }
}

@Composable
private fun FormParts(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    var tab by remember { mutableStateOf(1) }
    var level by remember { mutableStateOf(0) }
    var text by remember { mutableStateOf("Rita") }
    Column(Modifier.fillMaxSize().background(Bv.colors.bg).padding(28.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
      Row(horizontalArrangement = Arrangement.spacedBy(28.dp)) {
        Column(Modifier.width(520.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
          Text("Segmented (tabs)", style = MaterialTheme.typography.titleMedium)
          BvSeg(listOf(BvSegOption("Clues"), BvSegOption("Animals"), BvSegOption("Rules")), tab, { tab = it })
          Text("Segmented (single choice, second line, one disabled)", style = MaterialTheme.typography.titleMedium)
          BvSeg(
            listOf(
              BvSegOption("Easy", "12/100"),
              BvSegOption("Medium", "0/100"),
              BvSegOption("Hard", "0/100"),
              BvSegOption("Expert", "0/100", enabled = false),
            ),
            level,
            { level = it },
            radio = true,
          )
          Text("Text field", style = MaterialTheme.typography.titleMedium)
          BvTextField(text, { text = it }, label = "Name", hint = "Shown to your family.")
          BvTextField("", {}, label = "Email", placeholder = "rita@example.com")
          BvTextField("rita@", {}, label = "Email", error = "Enter a full email, like rita@example.com.")
          BvTextField("Locked", {}, label = "Disabled", enabled = false)
          BvTextField("A few\nlines of text", {}, label = "Notes", singleLine = false, minLines = 3)
        }
        Column(Modifier.width(520.dp), verticalArrangement = Arrangement.spacedBy(16.dp)) {
          Text("Google button", style = MaterialTheme.typography.titleMedium)
          BvGoogleButton({})
          BvGoogleButton({}, text = "Continue with Google", modifier = Modifier.fillMaxWidth())
          BvGoogleButton({}, enabled = false)
          BvProviderButton(BvProvider.BonaVulpes, {})
          BvProviderButton(BvProvider.BonaVulpes, {}, text = "Iniciar sessão com a Bona Vulpes", modifier = Modifier.fillMaxWidth())
          BvProviderButton(BvProvider.BonaVulpes, {}, enabled = false)
          Text("Progress", style = MaterialTheme.typography.titleMedium)
          BvProgress(0.62f)
          BvProgress(0.3f, small = true)
          BvProgress(0f)
          BvProgress(null)
          Text("Spinner", style = MaterialTheme.typography.titleMedium)
          Row(horizontalArrangement = Arrangement.spacedBy(20.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
            BvSpinner()
            BvSpinner(large = true)
          }
        }
      }
    }
  }
}

@Composable
private fun Games(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    Row(Modifier.fillMaxSize().background(Bv.colors.bg).padding(24.dp), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
      Column(Modifier.width(360.dp), verticalArrangement = Arrangement.spacedBy(8.dp)) {
        BvChoice("Monthly", selected = false, onSelect = {}, hint = "Resets on the 1st")
        BvChoice("Weekly", selected = true, onSelect = {}, hint = "Resets on Monday")
        BvChoice("Once", selected = false, onSelect = {}, enabled = false)
        BvStepper(4, {}, min = 1, max = 12)
        BvStepper(1, {}, min = 1, max = 12)
      }
      Column(Modifier.width(380.dp)) {
        BvPodium(
          listOf(BvPodiumEntry("Rita", "1 240", "RO"), BvPodiumEntry("Nuno", "1 105", "NB"), BvPodiumEntry("Ana Maria", "980", "AM")),
        )
      }
      BvCard(Modifier.width(380.dp)) {
        BvRankRow(1, "Rita Oliveira", "1 240", avatar = { BvAvatar("RO", size = BvAvatarSize.Small) })
        BvRankRow(2, "Nuno", "1 105")
        BvRankRow(3, "Ana Maria", "980")
        BvRankRow(4, "You", "912", current = true)
        BvRankRow(5, "Tiago Silva", "870")
      }
    }
  }
}

@Composable
private fun Surfaces(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    val c = Bv.colors
    Row(Modifier.fillMaxSize().background(c.bg).padding(24.dp), horizontalArrangement = Arrangement.spacedBy(24.dp)) {
      Column(Modifier.width(360.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        BvPanel(Modifier.fillMaxWidth(), color = c.accent, contentColor = c.onAccent, onClick = {}) { Text("Continue") }
        BvPanel(Modifier.fillMaxWidth(), color = c.accentSoft) {
          Text("Raised, soft")
          BvPanel(Modifier.fillMaxWidth(), raised = false, small = true) { Text("Flat and small, inside") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          BvTile({}, Modifier.size(60.dp)) { Text("1") }
          BvTile({}, Modifier.size(60.dp), color = c.successSoft, contentColor = c.successInk) { Text("2") }
          BvTile({}, Modifier.size(60.dp), color = c.sunken, contentColor = c.muted) { Text("3") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          BvToolButton("Notes", {}, on = true) { Text("N") }
          BvToolButton("Hint", {}) { Text("H") }
          BvToolButton("Clear", {}, enabled = false) { Text("C") }
        }
      }
      Column(Modifier.width(360.dp), verticalArrangement = Arrangement.spacedBy(14.dp)) {
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          BvChip(true, {}) { Text("Cow") }
          BvChip(false, {}) { Text("Pig") }
          BvChip(false, {}, faded = true) { Text("Duck") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          BvChip(true, {}, quiet = true) { Text("English") }
          BvChip(false, {}, quiet = true) { Text("Portugu\u00eas") }
        }
        Row(horizontalArrangement = Arrangement.spacedBy(8.dp)) {
          BvRadioDot(true)
          BvRadioDot(false)
        }
        BvSeg(listOf(BvSegOption("Como o telem\u00f3vel"), BvSegOption("Claro"), BvSegOption("Escuro")), 0, {}, Modifier.width(240.dp))
        BvSeg(listOf(BvSegOption("Drawings", leading = { BvDot(c.info) }), BvSegOption("Emojis", leading = { BvDot(c.success) })), 1, {})
      }
      BvDialogContent(Modifier.width(320.dp), title = "New animal!", actions = {
        BvButton(onClick = {}) { Text("Not now") }
        BvButton(onClick = {}, style = BvButtonStyle.Primary) { Text("Got it") }
      }) { Text("It has to stand on the edge of the board.") }
    }
  }
}

@Composable
private fun DataParts(
  dark: Boolean,
  fredoka: FontFamily,
) {
  BvTheme(dark = dark, fonts = BvFonts(display = fredoka)) {
    Column(Modifier.fillMaxSize().background(Bv.colors.bg).padding(24.dp), verticalArrangement = Arrangement.spacedBy(20.dp)) {
      Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        BvStat(
          "Open bugs",
          "12",
          Modifier.width(225.dp),
          delta = "18% fewer than last week",
          trend = BvTrend.Down,
          judgement = BvJudgement.Good,
          verdict = "Better",
        )
        BvStat("Revenue", "\u20ac4 210", Modifier.width(225.dp), delta = "6% more", trend = BvTrend.Up, judgement = BvJudgement.Good)
        BvStat(
          "Churn",
          "3.1%",
          Modifier.width(225.dp),
          delta = "0.4 pts more",
          trend = BvTrend.Up,
          judgement = BvJudgement.Bad,
          verdict = "Worse",
        )
        BvStat("Sessions", "980", Modifier.width(225.dp), delta = "no change", trend = BvTrend.Flat)
      }
      Row(horizontalArrangement = Arrangement.spacedBy(10.dp), verticalAlignment = androidx.compose.ui.Alignment.CenterVertically) {
        BvBadge("Done")
        BvBadge("Live", color = BvBadgeColor.Accent)
        BvBadge("Careful", color = BvBadgeColor.Warning)
        BvBadge("Error", color = BvBadgeColor.Danger)
        BvBadge("Info", color = BvBadgeColor.Info)
        BvTag("vegan")
        BvTag("sample data", kind = BvTagKind.Demo)
        BvTag("AI summary", kind = BvTagKind.Ai)
      }
      Row(horizontalArrangement = Arrangement.spacedBy(16.dp)) {
        BvCard(Modifier.width(225.dp)) { BvLoadingState() }
        BvCard(Modifier.width(225.dp)) {
          BvEmpty("No recipes yet", text = "Add the first one.", action = {
            BvButton(onClick = {}, style = BvButtonStyle.Primary) { Text("Add recipe") }
          })
        }
        BvCard(Modifier.width(225.dp)) {
          BvErrorState("We could not load your recipes", text = "The server did not answer.", reference = "RX-4F2K9", retry = {
            BvButton(onClick = {}) { Text("Try again") }
          })
        }
        BvCard(Modifier.width(225.dp)) {
          BvNoAccessState("You need the Cook role", text = "This book is shared with cooks only.", who = "Ask Rita, the book owner.")
        }
      }
      BvReadOnlyNote("You can view this book, but not edit it.", who = "Ask Rita for edit access.")
    }
  }
}

fun main(args: Array<String>) {
  val out = File(args[0]).apply { mkdirs() }
  val fredoka =
    FontFamily(
      Font(
        File(args[1]),
        weight = androidx.compose.ui.text.font.FontWeight.SemiBold,
        variationSettings =
          androidx.compose.ui.text.font.FontVariation
            .Settings(
              androidx.compose.ui.text.font.FontVariation
                .weight(600),
            ),
      ),
      Font(
        File(args[1]),
        weight = androidx.compose.ui.text.font.FontWeight.Bold,
        variationSettings =
          androidx.compose.ui.text.font.FontVariation
            .Settings(
              androidx.compose.ui.text.font.FontVariation
                .weight(700),
            ),
      ),
    )
  for (dark in listOf(false, true)) {
    val scene = ImageComposeScene(width = 1240, height = 640, density = Density(1.5f)) { Gallery(dark, fredoka) }
    val png = scene.render().encodeToData(EncodedImageFormat.PNG)!!.bytes
    scene.close()
    File(out, if (dark) "components-dark.png" else "components-light.png").writeBytes(png)
    val scene2 = ImageComposeScene(width = 1900, height = 840, density = Density(1.5f)) { Parts(dark, fredoka) }
    File(out, if (dark) "parts-dark.png" else "parts-light.png").writeBytes(scene2.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene2.close()
    val scene3 = ImageComposeScene(width = 1900, height = 760, density = Density(1.5f)) { Games(dark, fredoka) }
    File(out, if (dark) "games-dark.png" else "games-light.png").writeBytes(scene3.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene3.close()
    val scene4 = ImageComposeScene(width = 1500, height = 1250, density = Density(1.5f)) { DataParts(dark, fredoka) }
    File(out, if (dark) "data-dark.png" else "data-light.png").writeBytes(scene4.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene4.close()
    val scene5 = ImageComposeScene(width = 1240, height = 1150, density = Density(1.5f)) { FormParts(dark, fredoka) }
    File(out, if (dark) "form-dark.png" else "form-light.png").writeBytes(scene5.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene5.close()
    val scene6 = ImageComposeScene(width = 1700, height = 640, density = Density(1.5f)) { Surfaces(dark, fredoka) }
    File(
      out,
      if (dark) "surfaces-dark.png" else "surfaces-light.png",
    ).writeBytes(scene6.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene6.close()
  }
  println("rendered to $out")
}
