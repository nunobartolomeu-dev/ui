// Throwaway JVM project that compiles ../src and renders the components to PNG (no window needed).
// Run: ../../scripts/compose-preview.sh
plugins {
    kotlin("jvm") version "2.2.21"
    id("org.jetbrains.kotlin.plugin.compose") version "2.2.21"
    id("org.jetbrains.compose") version "1.9.3"
}
kotlin { jvmToolchain(21); compilerOptions { allWarningsAsErrors.set(true) } }
sourceSets { main { kotlin.srcDir("../src") } }
dependencies {
    implementation(compose.desktop.currentOs)
    implementation(compose.material3)
}
tasks.register<JavaExec>("render") {
    classpath = sourceSets.main.get().runtimeClasspath
    mainClass.set("PreviewKt")
    systemProperty("java.awt.headless", "true")
    args(providers.gradleProperty("out").get(), file("../fonts/Fredoka.ttf").absolutePath)
}
