# HELIX ECONOMY integrado en V8

Independent Global Economic & Market Intelligence Plugin.
Concepto y arquitectura: Laksen Merzoug. Implementación técnica: desarrollada con asistencia de OpenAI / ChatGPT.

Paquete recibido: HELIX-ECONOMY-V2.0-INDEPENDENT-GLOBAL-MARKET.zip (V2.0, no V2.1). Los originales se conservan en upstream/. El adaptador reutiliza Express y runJsonProcess de V8. No crea otro orquestador ni decide o ejecuta trading.

INICIAR PROGRAMA.bat carga ambos plugins y recupera sus interruptores persistentes. Portada: 01 GAME-DEVS, 02 ECONOMY. Cada panel puede abrirse como ventana flotante desde la portada o desde su pestaña. Es el mismo panel y bridge; cerrar devuelve el panel a la pestaña. No duplica colectores ni memoria.

ECONOMY funciona solo. GAME-DEVS funciona solo. Para trabajar juntos, activar ambos y seleccionar usar ECONOMY en GAME-DEVS: el servidor incorpora un snapshot con procedencia al proyecto. ECONOMY aporta contexto, nunca resultados de trading.

Memoria independiente: %LOCALAPPDATA%/DNA-Market-Helix/plugins/economy/economy.sqlite. Tablas de configuración, observaciones, colectas y world states. La colecta y su snapshot se guardan en una transacción; OFF cancela peticiones pendientes e impide escribir sus resultados. Intervalo por defecto 900 segundos, configurable entre 300 y 86400. Colecta manual con intervalo mínimo de 60 segundos.

Fuentes: ECB, Frankfurter, World Bank GDP/CPI, GDELT y cotizaciones del backend V8. Cada observación conserva fuente, URL, fecha del dato, fecha de recepción, unidad y antigüedad. Feeds fallidos quedan en diagnóstico; los datos antiguos permanecen identificados. No se inventa una temperatura cero: sin evidencia térmica documentada se devuelve null / INSUFFICIENT_DATA.

Endpoints:
- GET /plugins/economy/state
- GET /plugins/economy/world-state
- PUT /plugins/economy/config
- POST /plugins/economy/collect

Evento del bridge: helix:economy:world-state. El organismo expone economyContext y un resumen economy en su snapshot.

Validación: npm run test:economy; pruebas aisladas de 1 y 7 abejas con GAME-DEVS, independencia, persistencia, cancelación OFF y procedencia. La validación real está en ECONOMY_REAL_SOURCE_VALIDATION.json. GDELT falló en la última comprobación; ECB, Frankfurter, World Bank y V8 respondieron. FRED requiere clave y está desactivado. Eurostat, OECD, Treasury, SEC y conectores adicionales del paquete EXPANDED no están incluidos en el ZIP recibido.
