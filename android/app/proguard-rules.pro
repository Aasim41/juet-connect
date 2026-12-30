# JUET Connect ProGuard / R8 rules for release builds (minifyEnabled true)

# Preserve custom JavaScript interface used for native Google OAuth deep-link handoff
-keepclassmembers class in.juetconnect.app.MainActivity$JuetNativeBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepattributes JavascriptInterface

# Preserve Capacitor bridge and plugins (including PushNotifications)
-keep class com.getcapacitor.** { *; }
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod public *;
}
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }

# Preserve Firebase Cloud Messaging classes referenced dynamically
-keep class com.google.firebase.** { *; }
-dontwarn com.google.firebase.**
-keep class com.google.android.gms.** { *; }
-dontwarn com.google.android.gms.**

# Preserve line numbers for crash debugging
-keepattributes SourceFile,LineNumberTable
