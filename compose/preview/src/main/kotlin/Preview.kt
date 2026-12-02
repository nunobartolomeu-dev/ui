import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.padding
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
import com.bonavulpes.ui.BvDivider
import com.bonavulpes.ui.BvEmpty
import com.bonavulpes.ui.BvErrorText
import com.bonavulpes.ui.BvFonts
import com.bonavulpes.ui.BvLanguage
import com.bonavulpes.ui.BvLanguagePicker
import com.bonavulpes.ui.BvPageHead
import com.bonavulpes.ui.BvSettingRow
import com.bonavulpes.ui.BvSettingsGroup
import com.bonavulpes.ui.BvSheetContent
import com.bonavulpes.ui.BvSlider
import com.bonavulpes.ui.BvSwitch
import com.bonavulpes.ui.BvTheme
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

fun main(args: Array<String>) {
  val out = File(args[0]).apply { mkdirs() }
  val fredoka =
    FontFamily(
      Font(File(args[1]), weight = androidx.compose.ui.text.font.FontWeight.SemiBold),
      Font(File(args[1]), weight = androidx.compose.ui.text.font.FontWeight.Bold),
    )
  for (dark in listOf(false, true)) {
    val scene = ImageComposeScene(width = 1240, height = 640, density = Density(1.5f)) { Gallery(dark, fredoka) }
    val png = scene.render().encodeToData(EncodedImageFormat.PNG)!!.bytes
    scene.close()
    File(out, if (dark) "components-dark.png" else "components-light.png").writeBytes(png)
    val scene2 = ImageComposeScene(width = 1900, height = 840, density = Density(1.5f)) { Parts(dark, fredoka) }
    File(out, if (dark) "parts-dark.png" else "parts-light.png").writeBytes(scene2.render().encodeToData(EncodedImageFormat.PNG)!!.bytes)
    scene2.close()
  }
  println("rendered to $out")
}
