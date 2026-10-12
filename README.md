# HELIX Organism

HELIX es un organismo digital experimental para investigar mercados, coordinar una colmena de agentes y probar ideas mediante paper trading. Reúne análisis de mercado, proyectos y experimentos de Devs, aprendizaje, contabilidad y una interfaz visual para observar lo que hace cada módulo.

La idea es que el organismo pueda evolucionar sin perder su historial ni confundir una simulación con una operación real. Este repositorio publica el código de HELIX, Ojo de Águila y 7Bee. Las memorias guardadas y las credenciales permanecen fuera de GitHub.

## Qué hace

- **HELIX / colmena:** evalúa propuestas de las abejas, compara señales, asigna recursos y controla exposición, costes y duplicados. La población es configurable; la instalación principal utiliza 1.000 abejas.
- **Devs:** organiza proyectos y experimentos por activo, permite ampliar el universo de trabajo y conserva la procedencia de los resultados. Nike, Apple, NVIDIA, Palantir y Coca-Cola forman parte del universo de trabajo inicial.
- **Ojo de Águila:** analiza oportunidades de largo plazo. Las nuevas entradas de su lógica Dev requieren experimentos concluidos y datos recientes. Su cuenta PAPER permanece separada.
- **7Bee:** coordina siete agentes dedicados a BTC, con su propia cuenta y memoria. Lee la memoria maestra mediante un adaptador de solo lectura.
- **Economy:** aporta contexto económico y observaciones para la investigación.
- **Finance:** registra movimientos, posiciones, costes y resultados de HELIX en SQLite, evita duplicados y permite conciliar la contabilidad.
- **Interfaz:** incluye mercados Global y Temperature, gráficos de posiciones, ventanas RCT que pueden moverse entre pantallas, cuentas, proyectos y visualizaciones de la colmena.
- **Superinstance:** ofrece contexto y chat, con proveedores locales o externos configurados por cada instalación. Los modelos de IA no se distribuyen aquí.

Las funciones de mercado dependen de la disponibilidad y frescura de sus proveedores. PAPER utiliza capital virtual. Las conexiones a brokers requieren configuración propia y autorizaciones específicas; no se activan por publicar o clonar este repositorio. El proyecto no demuestra rentabilidad ni capacidad predictiva.

## Código incluido

| Carpeta | Contenido |
| --- | --- |
| `src/` | Interfaz, organismo, señales, asignación y visualizaciones |
| `server/` | API, Finance, memoria, proveedores y servicios |
| `plugins/eagle-eye/` | Ojo de Águila: servicio e interfaz |
| `integrations/sevenbee/` | 7Bee: aplicación Python, interfaz y adaptadores |
| `plugins/game-devs/` y `plugins/economy/` | Proyectos, experimentos y contexto económico |
| `tests/` | Pruebas del motor y sus integraciones |

## Desarrollo e instalación

La instalación principal está preparada para Windows. Requiere Node.js 20.19+ o 22.12+ y Python 3.10+. La interfaz se puede compilar sin copiar memorias:

```powershell
npm ci
npm --prefix server ci
npm run build
```

Para ejecutar el organismo completo, consulta [SETUP.md](docs/SETUP.md). El arranque requiere una topología local y memorias existentes verificadas. Si faltan, el backend informa del error: no sustituye el historial por bases vacías. Copia las plantillas, completa tus propias rutas y conserva los archivos privados fuera del repositorio.

Comprobaciones del cálculo y la asignación:

```powershell
$env:PYTHON = "py"
node tests/calculation-allocation-audit.mjs
py tests/finance-snapshot-transaction.py
node tests/micro-investment.mjs
node tests/v844-hive-architecture.mjs
```

Hay pruebas antiguas que comparan checkpoints históricos locales no distribuidos y políticas anteriores. No se presenta la totalidad de esas pruebas como una suite portable validada.

## Se aceptan mejoras

El organismo está en desarrollo y **se aceptan ideas, correcciones y mejoras**. Puedes abrir un issue para explicar un problema o proponer una función, y enviar un pull request con una solución concreta.

Son especialmente útiles las aportaciones sobre cálculos, asignación, costes, separación de cuentas, experimentos reproducibles, calidad de datos, rendimiento y una interfaz más funcional. Incluye pruebas y explica qué cambia. Conserva los módulos que funcionan y no adjuntes memorias reales, credenciales ni historiales de cuentas. Consulta [CONTRIBUTING.md](CONTRIBUTING.md).

## Memorias y componentes externos

Esta publicación no contiene bases SQLite, diarios de operaciones, recuerdos, resultados privados de experimentos, cookies, claves de API, modelos de IA ni archivos de configuración de la instalación. Los registros de exclusión de aprendizaje incluidos son plantillas sin identificadores históricos. Lee [DATA_POLICY.md](docs/DATA_POLICY.md).

Las fuentes, referencias y componentes de terceros conservan sus licencias: [THIRD_PARTY.md](THIRD_PARTY.md). No se asigna una licencia general nueva al código del propietario con esta publicación.

Proyecto relacionado: [tablero social del organismo](https://neurosocialnet-hash.github.io/x-virality-board/).
