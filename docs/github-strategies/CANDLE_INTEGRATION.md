# Estrategias con velas reales y memoria opcional

Se integran Triple Supertrend, EMA con Heikin-Ashi y Volatility System como adaptaciones experimentales long-only PAPER. Las referencias de Freqtrade y el indicador Supertrend tienen commit, hash y licencia conservados en manifest.json. Los archivos Python son referencias; no se ejecutan.

Se asignan 48 abejas adicionales, repartidas entre las tres estrategias, sin reemplazar asignaciones bloqueadas ni abejas con operaciones o posiciones. BTC permanece reservado a 7Bee. Esta cohorte trabaja con SPY, QQQ, GLD y TLT en Helix.

El backend consulta velas OHLCV de Yahoo Finance: 5 minutos para EMA/Heikin-Ashi y 60 minutos para Supertrend y Volatility System. Solo se aceptan velas completas, válidas y cerradas. Volatility System agrega tres velas horarias contiguas en bloques UTC de 3 horas; bloques incompletos se excluyen. La alineación UTC es una adaptación explícita; no se afirma equivalencia con todas las sesiones originales de Freqtrade. No se fabrican máximos, mínimos ni volumen a partir de cotizaciones.

Supertrend reproduce las bandas y el ATR simple de la dependencia técnica fijada, con parámetros de entrada 8/4, 9/7, 8/1 y salida 16/1, 18/3, 18/6. EMA utiliza semillas SMA para EMA20/50/100 y Heikin-Ashi recursivo. Se conserva la condición de salida del archivo original, incluido el cruce ascendente EMA50/EMA100 con vela Heikin-Ashi bajista; no se cambia silenciosamente por un cruce bajista. Volatility System compara el cambio de cierre con el doble ATR Wilder de la barra anterior. Su señal corta se adapta a cierre del largo: no se habilitan cortos, apalancamiento ni aumento automático de posiciones.

Directiva CANDLE_PAPER_CONTEXT_ONLY_V1: en OPERAR ESTRATEGIAS, la falta de Supermemory, muestras, respaldo, consulta reciente, umbral o beneficio/riesgo histórico no veta estas tres estrategias. La memoria sigue consultándose cuando está disponible; los resultados reales confirmados conservan su procedencia en el recorrido de memoria existente. No se inventan muestras ni se transfiere confianza BTC a otros activos. Los resultados se marcan OPTIONAL_CONTEXT_RESULTS_ONLY y confidenceValidated=false.

La directiva mantiene referencias de proyectos Devs y consulta reciente de Economy como contexto, además de señal técnica confirmada y vigente. No elimina controles de saldo, exposición, reserva, pérdidas, costes, liquidez, volatilidad, precio reciente, mercado abierto, duplicados y confirmación contable. El máximo de cada nueva entrada es 0,1 % del patrimonio. LIVE no recibe esta excepción. No hay garantía de operación si faltan datos reales o proyectos compatibles.

Las tablas ROI, stops y filtros exit_profit_only de Freqtrade no sustituyen los límites de Helix. Los parámetros originales son referencias experimentales, no resultados validados para estos activos.

Comprobación: tests/candle-strategies.mjs y tests/market-candles.mjs cubren entradas/salidas, semillas ATR/EMA, barras inválidas/futuras/incompletas/caducadas, procedencia/hash, cohorte idempotente, propuestas PAPER sin memoria, asignación limitada, rechazo LIVE y exclusión BTC.
