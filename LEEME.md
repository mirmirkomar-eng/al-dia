# Al día

App de suscripciones en pesos y dólares, con calendario. HTML, CSS y JavaScript sin dependencias ni compilación.

## Instalarla

Creá un repositorio nuevo en GitHub, subí el **contenido** de esta carpeta a la raíz y activá Pages en Settings → Pages (Deploy from a branch, `main`, `/root`). Abrí la dirección en Chrome del celular y elegí «Instalar app» en el menú, o el botón que aparece en Ajustes. Después de la primera carga funciona sin conexión.

El código queda visible para quien vea el repositorio; tus suscripciones no, porque nunca salen del dispositivo. Cada dispositivo guarda lo suyo: para pasar los datos de uno a otro usá Exportar e Importar en Ajustes. Si borrás los datos del sitio en Chrome, se pierden, así que conviene exportar una copia de vez en cuando.

Si cambiás cualquier archivo, subí el número de `VERSION` en `sw.js`. Si no, los teléfonos siguen usando la copia vieja.

## Cómo calcula

- Los importes son enteros en centavos.
- El día 29, 30 o 31 pasa al último día en los meses más cortos y vuelve al original después.
- Al cambiar un importe elegís desde cuándo vale. Los meses anteriores conservan el precio viejo.
- Dólares a pesos: importe × cotización, más el recargo si va con tarjeta. La cotización la cargás vos y no se actualiza sola.
- «Con tarjeta» usa la fecha en que se renueva el servicio, no la del vencimiento del resumen.
- Los meses pasados son lo previsto según lo cargado, no un registro de pagos hechos.

## Archivos

- `js/core.js`: fechas, importes y cálculos, sin pantalla.
- `js/catalogo.js`: servicios y dibujos. Para sumar un servicio agregá una línea.
- `js/datos.js`: guardado local.
- `js/app.js` y `estilos.css`: interfaz.
- `sw.js` y `manifest.json`: uso sin conexión e instalación.

## Widgets nativos

Un sitio web no puede poner widgets en la pantalla de inicio de Android ni de iOS. Hace falta una app nativa chica que muestre esta web por dentro y comparta los datos con el widget. Lo que ya está preparado:

Cada vez que cambian los datos, la web llama a `AlDiaNativo.guardarWidget(json)` si ese objeto existe. El JSON sale de `Core.fotoWidget()` y trae el pendiente del mes, los tres próximos cargos, las marcas del minicalendario y una `agenda` con los cargos de tres meses. Con la agenda el widget puede recalcular cada día sin abrir la app. Los importes vienen en centavos y las fechas como `aaaammdd`.

**Android (Kotlin, Jetpack Glance).** Una `Activity` con un `WebView` que cargue la web, con `domStorageEnabled` activo, y este puente:

```kotlin
class Puente(private val ctx: Context) {
    @JavascriptInterface
    fun guardarWidget(json: String) {
        ctx.getSharedPreferences("aldia", Context.MODE_PRIVATE)
            .edit().putString("foto", json).apply()
        CoroutineScope(Dispatchers.Default).launch { WidgetAlDia().updateAll(ctx) }
    }
}
// webView.addJavascriptInterface(Puente(applicationContext), "AlDiaNativo")
```

`WidgetAlDia` es un `GlanceAppWidget` que lee `foto`, elige 2×2, 4×2 o 4×4 con `SizeMode.Responsive` y abre la `Activity` con `actionStartActivity`. Un trabajo diario de `WorkManager` lo redibuja después de medianoche. Cargá en ese `WebView` solo tu propia dirección, porque el puente queda expuesto a la página que se abra. Una app hecha con TWA no sirve para esto: no puede leer los datos de la web.

**iOS (Swift, WidgetKit).** Una app con `WKWebView` y un `WKScriptMessageHandler`. Definí `AlDiaNativo` con un `WKUserScript` que reenvíe el JSON, guardalo en `UserDefaults` de un App Group y llamá a `WidgetCenter.shared.reloadAllTimelines()`. El `TimelineProvider` genera una entrada por día a partir de la agenda, para `systemSmall`, `systemMedium` y `systemLarge`.

La parte nativa es una orientación: no está compilada ni probada. Los datos de la web instalada y los del `WebView` son distintos, así que hay que exportar de una e importar en la otra.

Tipografía Inter, licencia SIL OFL (en `fonts/`).
