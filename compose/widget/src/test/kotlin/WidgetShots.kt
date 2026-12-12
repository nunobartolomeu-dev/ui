@file:OptIn(androidx.glance.appwidget.ExperimentalGlanceRemoteViewsApi::class)

import android.content.Context
import android.graphics.Bitmap
import android.graphics.Canvas
import android.view.View
import android.widget.FrameLayout
import androidx.compose.ui.unit.DpSize
import androidx.compose.ui.unit.dp
import androidx.glance.GlanceId
import androidx.glance.action.Action
import androidx.glance.action.ActionParameters
import androidx.glance.action.actionParametersOf
import androidx.glance.appwidget.GlanceRemoteViews
import androidx.glance.appwidget.action.ActionCallback
import androidx.glance.appwidget.action.actionRunCallback
import androidx.test.core.app.ApplicationProvider
import com.bonavulpes.ui.widget.BvWidgetAddButton
import com.bonavulpes.ui.widget.BvWidgetContainer
import com.bonavulpes.ui.widget.BvWidgetHeader
import com.bonavulpes.ui.widget.BvWidgetTickRow
import kotlinx.coroutines.runBlocking
import org.junit.Assert.assertTrue
import org.junit.Test
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import org.robolectric.annotation.Config
import org.robolectric.annotation.GraphicsMode
import java.io.File

class NoopCallback : ActionCallback {
  override suspend fun onAction(
    context: Context,
    glanceId: GlanceId,
    parameters: ActionParameters,
  ) {}
}

/** Renders the widget parts through Glance -> RemoteViews -> real Android views (Robolectric native graphics) to PNG. */
@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h640dp-xxhdpi")
class LightShots : Shots("light")

@RunWith(RobolectricTestRunner::class)
@GraphicsMode(GraphicsMode.Mode.NATIVE)
@Config(sdk = [35], qualifiers = "w360dp-h640dp-night-xxhdpi")
class DarkShots : Shots("dark")

abstract class Shots(
  private val mode: String,
) {
  private val noop: Action = actionRunCallback<NoopCallback>(actionParametersOf())

  @Test
  fun render() {
    val ctx = ApplicationProvider.getApplicationContext<Context>()
    val remote =
      runBlocking {
        GlanceRemoteViews().compose(ctx, DpSize(300.dp, 200.dp)) {
          BvWidgetContainer {
            BvWidgetHeader("Today", "+ Note", noop)
            BvWidgetTickRow("Take vitamins", true, noop)
            BvWidgetTickRow("Water the plants", false, noop)
            BvWidgetTickRow("Call mum", false, noop)
            BvWidgetAddButton("Add task", noop)
          }
        }
      }
    val density = ctx.resources.displayMetrics.density
    val view: View = remote.remoteViews.apply(ctx, FrameLayout(ctx))
    val w = (300 * density).toInt()
    view.measure(
      View.MeasureSpec.makeMeasureSpec(w, View.MeasureSpec.EXACTLY),
      View.MeasureSpec.makeMeasureSpec((200 * density).toInt(), View.MeasureSpec.EXACTLY),
    )
    view.layout(0, 0, view.measuredWidth, view.measuredHeight)
    val bmp = Bitmap.createBitmap(view.measuredWidth, view.measuredHeight, Bitmap.Config.ARGB_8888)
    // wallpaper stand-in so the rounded corners and outline are visible
    Canvas(bmp).apply {
      drawColor(if (mode == "dark") 0xFF2B2B33.toInt() else 0xFFB8D4E8.toInt())
      view.draw(this)
    }
    val out = File(System.getProperty("bv.out") ?: "build/shots").apply { mkdirs() }
    File(out, "widget-$mode.png").outputStream().use { bmp.compress(Bitmap.CompressFormat.PNG, 100, it) }
    assertTrue(File(out, "widget-$mode.png").length() > 1000)
  }
}
