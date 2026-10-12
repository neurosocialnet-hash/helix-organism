# Estrategias GitHub y modo operativo PAPER

Se añaden GITHUB_SMA_10_20_QUOTE y GITHUB_RSI_WILDER_QUOTE, con referencias inmutables, hashes y licencias en manifest.json. Los archivos Python se conservan como referencias y no se ejecutan. Las adaptaciones emplean muestras distintas de cotizaciones, no las barras diarias de los ejemplos; solo abren largos en PAPER. No heredan rentabilidades ni una probabilidad de éxito de los repositorios.

48 abejas reciben las estrategias sin sustituir asignaciones manuales, cohortes anteriores ni abejas con posiciones o transacciones. Las restauraciones repiten esta asignación de forma idempotente.

El botón OPERAR ESTRATEGIAS del menú activa STRATEGY_DEVS_ECONOMY. En ese modo las propuestas se limitan a activos asociados a proyectos de Devs y a la gestión de posiciones existentes. Se consultan el estado de Economy y Supermemory en lectura. Se omiten la fase adaptativa de aprendizaje, el veto de observadores, el requisito de COMMIT de Devs y las comparaciones entre confianza ambiental y fuerza técnica. Los resultados de operaciones confirmadas siguen registrándose con su procedencia.

Este modo es un piloto PAPER: requiere consultas recientes de Supermemory y Economy y la directiva PAPER experimental habilitada. La memoria aporta contexto; su umbral de confianza y su beneficio/riesgo históricos no autorizan o vetan la entrada. Las nuevas entradas se limitan al 0,1 % del patrimonio por orden. Se mantienen saldo, reserva, exposición, liquidez, volatilidad, spread, deslizamiento, pérdidas, precios, mercado abierto, deduplicación y confirmación contable. Las salidas de posiciones existentes no requieren que siga disponible el contexto de entrada. LIVE no admite este modo.

La fuerza técnica se muestra como puntuación, nunca como probabilidad de ganancia. El modo habitual mantiene sus filtros anteriores. La transferencia del injerto BBAND_RSI a las dos nuevas estrategias es experimental y explícita; no valida las estrategias ni modifica los registros históricos.

Validación: reglas de cruce, RSI Wilder con histéresis, procedencia/hash, cohortes idempotentes, modo PAPER, rechazo LIVE, datos caducados, spread excesivo, contabilidad PAPER aislada y deduplicación. Las pruebas no son operaciones de producción.
