# Mejoras y colaboración

Se aceptan mejoras, correcciones y propuestas para HELIX, Ojo de Águila y 7Bee.

Para proponer una idea, abre un issue con el problema, el comportamiento esperado y un ejemplo reproducible. Para enviar código, crea una rama y un pull request que explique qué cambia y cómo lo has probado.

## Reglas del proyecto

- Conserva la arquitectura, las APIs y los módulos funcionales.
- Mantén separadas las cuentas PAPER/LIVE y las de HELIX, 7Bee y Ojo.
- Finance es la autoridad del saldo y las posiciones de HELIX; BTC corresponde a 7Bee.
- No fabriques precios, ejecuciones, probabilidades, recuerdos o resultados para superar una comprobación.
- Separa movimiento del mercado, comisiones, spread y slippage.
- Para cambios de cálculo o asignación, añade una prueba que reproduzca el fallo y compruebe el resultado correcto.
- No uses datos futuros en decisiones históricas. No presentes simulaciones como validación LIVE.
- Respeta las licencias y la procedencia de las dependencias.

Nunca adjuntes memorias guardadas, extractos de cuentas, tokens, cookies o archivos `.env`. Usa datos de prueba artificiales identificados como tales. Los problemas de seguridad deben seguir [SECURITY.md](SECURITY.md).
