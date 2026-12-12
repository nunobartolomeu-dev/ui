// Android-only module: Jetpack Glance has no JVM/desktop target, so it can't live in the shared Compose sources.
// Tokens are not copied by hand: BvTokens.kt (generated from src/tokens.css) is synced from ../src at build time.
// Previews/tests: ../../scripts/widget-preview.sh
plugins {
  id("com.android.library") version "8.13.0"
  id("org.jetbrains.kotlin.android") version "2.2.21"
  id("org.jetbrains.kotlin.plugin.compose") version "2.2.21"
}
android {
  namespace = "com.bonavulpes.ui.widget"
  compileSdk = 36
  defaultConfig { minSdk = 26 }
  compileOptions {
    sourceCompatibility = JavaVersion.VERSION_17
    targetCompatibility = JavaVersion.VERSION_17
  }
  // Theme.Bv (generated XML theme, compose/res) compiles here too, so a broken theme fails the widget build
  sourceSets.getByName("main").res.srcDir("../res")
  testOptions { unitTests { isIncludeAndroidResources = true } }
}
kotlin {
  compilerOptions {
    jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17)
    allWarningsAsErrors.set(true)
  }
  sourceSets.getByName("main").kotlin.srcDir(
    tasks.register<Copy>("syncTokens") {
      from("../src/com/bonavulpes/ui/BvTokens.kt")
      into(layout.buildDirectory.dir("generated/bvtokens"))
    },
  )
}
tasks.withType<Test>().configureEach { providers.gradleProperty("out").orNull?.let { systemProperty("bv.out", it) } }
dependencies {
  api("androidx.glance:glance-appwidget:1.1.1")
  testImplementation("junit:junit:4.13.2")
  testImplementation("org.robolectric:robolectric:4.16")
  testImplementation("androidx.test:core:1.6.1")
}
