# Cambios definitivos del frontend

Fecha de consolidación: 2026-12-06

Este documento registra las diferencias principales entre la versión que dependía de estados y datos locales y la versión actual. No es un contrato de backend; las APIs que aún faltan se especifican en [CONTRATOS_BACKEND_PENDIENTES.md](docs/CONTRATOS_BACKEND_PENDIENTES.md).

## Sesión y permisos

**Antes:** las páginas administrativas podían abrirse directamente; cerrar sesión solo borraba el perfil local; varios componentes tomaban el rol desde `localStorage` sin validar la sesión.

**Ahora:**

- [AuthContext.jsx](src/auth/AuthContext.jsx) valida el perfil con `/api/v1/auth/me` al iniciar la aplicación.
- [RutaProtegida.jsx](src/auth/RutaProtegida.jsx) protege cuenta, carrito y rutas `/admin/*`; las rutas de administrador y vendedor tienen permisos distintos.
- [api.js](src/services/api.js) agrega el Bearer a las solicitudes, renueva el access token mediante refresh rotativo y trata una sesión expirada.
- `logout()` revoca el refresh token y limpia la sesión local; el login retorna a la ruta solicitada.
- Navbar y footer muestran la identidad validada por el contexto de sesión.

El guard de React mejora navegación y presentación; la autorización real sigue correspondiendo a los servicios backend.

## Catálogo y administración

**Antes:** Home y varios hooks administrativos leían productos/categorías desde `localStorage`; el carrito podía rechazar productos de API por no encontrar su ID local.

**Ahora:**

- [useIndex.js](src/assets/js/tienda/useIndex.js) carga Home desde la API de catálogo y muestra carga/error.
- El enlace `?descuento=25` selecciona el filtro correspondiente; limpiar filtros elimina también los parámetros de URL.
- El botón `+` del carrito consulta el producto y stock actual al backend antes de aumentar la cantidad.
- El listado, editor, detalle, baja lógica y stock crítico de productos usan los endpoints de catálogo. El editor envía el `codigo` requerido y permite cambiar el estado activo.
- El CRUD de categorías usa GET/POST/PUT/DELETE backend y permite activar/desactivar. Los conflictos con productos activos los decide el servidor.
- Los usuarios admin se leen, crean, actualizan y desactivan en auth-service. El formulario envía `nombre`, `apellidos`, RUN, rol, estado e IDs reales de región/comuna.
- El dashboard administrativo obtiene conteos de productos, stock crítico y usuarios de sus servicios.
- El color ahora se escribe en cada producto; se retiró la paleta editable guardada solo en el navegador.

El backend aún no tiene un indicador ni un endpoint para administrar productos destacados. La pantalla de destacados lo informa y Home muestra productos del catálogo sin simular una selección compartida.

## Despacho

**Antes:** la configuración y una tarifa fija se calculaban desde `localStorage`; el formulario manual de dirección no proporcionaba coordenadas.

**Ahora:**

- El panel de despacho carga y actualiza la configuración mediante GET/PUT.
- [MapaDireccion.jsx](src/components/tienda/MapaDireccion.jsx) permite marcar coordenadas; el carrito envía dirección y punto al endpoint backend de cotización.
- El precio y distancia mostrados después de cotizar vienen de la respuesta del servidor.
- El proxy de Vite envía `/api` al Gateway en desarrollo para evitar CORS al usar el puerto `5174`.

El cliente escribe la dirección y marca el punto por separado; debe comprobar que coincidan. Los tiles usan OpenStreetMap y se debe confirmar el proveedor/condiciones de uso para el tráfico de producción.

## Funciones bloqueadas hasta tener API

- **Checkout, pago, boletas, reportes e historial:** se eliminó el pago simulado que registraba órdenes y descontaba stock local. El carrito explica que no se crea una orden ni se cobra; el historial y reportes no presentan datos de prueba.
- **Contacto:** el formulario ya no guarda el mensaje en `localStorage` ni afirma que fue enviado. Muestra que backend aún no ofrece ese servicio.
- **Destacados:** no se guarda una selección local con apariencia de compartida.

Los contratos de request/response, reglas de stock e idempotencia, autorización, pago, contacto e historial están en [docs/CONTRATOS_BACKEND_PENDIENTES.md](docs/CONTRATOS_BACKEND_PENDIENTES.md).

## Responsive y pruebas

- Se ajustó el caption del carrusel en móviles estrechos para que quepa dentro del banner.
- No se detectó overflow horizontal en vistas públicas ni en el carrito/mapa a 320, 360, 375, 414, 768 y 1280 px.
- `pnpm lint`: aprobado.
- `pnpm test -- --run`: 8 archivos y 26 pruebas aprobadas.
- `pnpm build`: aprobado; el bundle JavaScript supera el umbral de 500 kB y Vite conserva su advertencia correspondiente.

La integración fue probada con respuestas API simuladas en pruebas/navegador. El Gateway respondió `401` al usar credenciales de prueba no válidas; falta una prueba de extremo a extremo con servicios y credenciales de desarrollo reales.

## Pendientes de seguridad/operación

- Los tokens aún se guardan en `localStorage`. Migrar el refresh token a cookie `HttpOnly; Secure; SameSite` requiere cambios coordinados en auth-service y protección CSRF.
- Configurar CORS con los orígenes reales de producción; el proxy solo resuelve el desarrollo local.
- El contenido editorial de banners/noticias sigue siendo estático en el frontend porque no existe API de contenido.
