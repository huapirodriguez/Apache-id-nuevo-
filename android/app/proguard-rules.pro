# Conserva interfaces JavaScript puente de Capacitor para WebView
-keepclassmembers class * {
    @android.webkit.JavascriptInterface <methods>;
}
-keep class com.getcapacitor.** { *; }
-keep class com.secondbit.app.MainActivity { *; }

# Conserva atributos mínimos para diagnósticos seguros sin exponer rutas locales
-keepattributes SourceFile,LineNumberTable
-renamesourcefileattribute SourceFile
