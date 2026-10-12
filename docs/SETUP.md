# Preparar una instalación propia

1. Instala las dependencias del frontend y del servidor con `npm ci` y `npm --prefix server ci`.
2. Copia `docs/memory_topology.example.json` a un archivo privado. Completa `project`, `sevenbeeProject` y las siete rutas de `paths` con ubicaciones absolutas de memorias existentes verificadas. `sevenbeeProject` debe apuntar a `integrations/sevenbee` dentro de tu clon.
3. El lanzador de Windows espera esa topología en `%LOCALAPPDATA%/DNA-Market-Helix/state/memory_topology.json`. Mantén ese archivo y las bases fuera del repositorio. Los servicios también reconocen `HELIX_MEMORY_TOPOLOGY` según su código de arranque.
4. Copia `integrations/sevenbee/config.example.json` como `config.json` en esa carpeta, y completa las rutas de memoria. Es una configuración inicial de la aplicación, no un saldo o estado guardado. El archivo local `config.json` queda ignorado por Git.
5. Si usas IA o un broker, configura tus credenciales localmente. `configuracion-ai.env.example` y `integrations/sevenbee/.env.example` contienen ejemplos sin claves. No actives operaciones reales como parte de la instalación o de las pruebas.
6. Ejecuta `INICIAR PROGRAMA.bat` una vez verificadas las memorias. El lanzador valida el estado y registra fallos; no garantiza que fuentes externas de mercado o servicios opcionales estén disponibles.

Puertos de la instalación: interfaz HELIX 5173, API 3001, 7Bee 8787, Ojo 8789 y adaptador de memoria de Ojo 8790.

Esta publicación es una distribución de código, no una exportación de la instalación personal. No trae bases preentrenadas, balances, experiencias de aprendizaje ni modelos. Las referencias públicas de conectoma y las definiciones de estrategias son recursos de código y visualización, no memorias operativas guardadas.
