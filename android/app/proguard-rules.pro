# Conserva anotaciones en tiempo de ejecución requeridas por @JavascriptInterface, @CapacitorPlugin y @PluginMethod
-keepattributes *Annotation*,SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile

# Conserva interfaces JavaScript puente de Capacitor para WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep @interface com.getcapacitor.** { *; }
-keep class com.getcapacitor.** { *; }
-keep @com.getcapacitor.annotation.CapacitorPlugin class * { *; }
-keep class * extends com.getcapacitor.Plugin {
    <init>(...);
}
-keepclassmembers class * extends com.getcapacitor.Plugin {
    @com.getcapacitor.PluginMethod <methods>;
}
-keep class org.apache.cordova.** { *; }
-keep class com.secondbit.apacheid.MainActivity { *; }
-dontwarn org.apache.cordova.**
