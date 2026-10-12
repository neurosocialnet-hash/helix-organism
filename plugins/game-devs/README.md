# GAME-DEVS integrado en HELIX V8.43

Plugin cognitivo independiente, apagado por defecto. Conserva el host, su población, memoria, aprendizaje, autorización colectiva y contabilidad.

La portada abre GAME-DEVS desde el bot?n izquierdo 01 y ECONOMY desde el 02. INICIAR PROGRAMA.bat arranca el backend que carga el adaptador y recupera sus interruptores. En el panel GAME-DEVS est?n: interruptores RCT / GAME-DEVS, motor RCT / GAME-DEVS / A/B / NONE y cohorte inicial de 1 o 7 abejas. A/B es comparación en sombra: solo la propuesta RCT se envía a autorización. En GAME-DEVS la propuesta del proyecto sustituye únicamente la de su abeja participante; nunca multiplica órdenes. El interruptor RCT afecta a la cognición, no al presupuesto ni a las directivas globales de riesgo.

El proyecto conserva investigación, diseño, tres fases de tres dimensiones, TEST, COMMIT, RESULT, REVIEW y LEARN. BUY / SELL / WATCH / HOLD / ABSTAIN son tesis propuestas, no ejecuciones. Las dimensiones y los pesos se conservan del ZIP. No se importan sus empleados ficticios, contratos aleatorios, capital simulado ni host de demostración.

La memoria se guarda en DATA_HOME/plugins/game-devs/gamedevs.sqlite. Sus tablas projects, events y learning_reports conservan beeId, projectId, activo, revisión y provenance. Las actualizaciones son transaccionales y rechazan revisiones obsoletas. Los informes vuelven mediante el bridge a bee.pluginLearning.gamedevs, sin incrementar los contadores de operaciones ni escribir directamente la memoria histórica V8. Al reiniciar se recuperan desde SQLite; la entrega es idempotente.

El contexto market procede exclusivamente de una cotización reciente del backend V8; no se acepta el precio declarado por el navegador. El resultado posterior debe usar el mismo origen. synthetic siempre permanece synthetic y nunca entra al circuito de ejecución. Un resultado market es una evaluación observacional/contrafactual, no un PnL realizado. Los resultados broker y economy no se aceptan como sustitutos ni generan fallback sintético.

Los COMMIT market elegibles pasan a las propuestas existentes, con comprobación técnica del activo y del lado, y después a agregación, economía RCT global, riesgo y Paper. El historial de las ejecuciones nuevas conserva las asignaciones de proyectos y su procedencia. Esta primera validación prueba el ciclo cognitivo y persistencia; no valida rentabilidad ni ejecución de dinero real.

Endpoints:
- GET /plugins/game-devs/state
- GET /plugins/game-devs/reference
- PUT /plugins/game-devs/config
- POST /plugins/game-devs/projects
- POST /plugins/game-devs/projects/:id/advance
- POST /plugins/game-devs/projects/:id/result

Evento del bridge nativo: helix:gamedevs:learning. No se instala otro event bus, orchestrator, bee manager ni memory manager.

Pruebas: PYTHON=py node tests/v844-gamedevs.mjs (PowerShell: $env:PYTHON='py'). Validación contra el servidor: node tools/validate_gamedevs_runtime.mjs http://localhost:3002. Los proyectos de validación son sintéticos y se conservan identificados en GAME-DEVS MEMORY.

ECONOMY: integrado como plugin independiente; ver ../economy/README.md. El control useEconomy adjunta contexto del servidor cuando ambos plugins estan ON. Sin esa opcion GAME-DEVS funciona solo. La procedencia conserva economySnapshotId y LearningReport.economyContext. Los paneles flotantes comparten el mismo nodo DOM, bridge y memoria con la portada; cerrarlos devuelve el panel a su pestana.
