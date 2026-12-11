# Revisión de lógica de tienda

Fecha: 2026-12-06

Revisión estática de los flujos de cliente, catálogo, compra, autenticación, panel administrativo, controles y animaciones. Se verificaron en navegador los enlaces de catálogo y el comportamiento responsive, pero no se pudo completar una compra real: el backend en `localhost:8080` no estaba disponible y el checkout actual es explícitamente una simulación.

## Hallazgos

### Alta: el catálogo, el panel y el checkout usan fuentes de datos distintas

El catálogo de `/productos` se obtiene de la API en [useProductos.js](src/assets/js/tienda/useProductos.js#L27), pero el stock de “Añadir al carrito” se consulta desde el catálogo local de `localStorage` en [useProductos.js](src/assets/js/tienda/useProductos.js#L78) y [catalogo.js](src/assets/js/tienda/catalogo.js#L433). Antes de registrar una compra, el checkout vuelve a validar el stock local y descuenta ese mismo catálogo en [useCarrito.js](src/assets/js/tienda/useCarrito.js#L299) y [useCarrito.js](src/assets/js/tienda/useCarrito.js#L485). El panel administrativo también lee productos locales en [useAdminProductos.js](src/assets/js/admin/useAdminProductos.js#L11), mientras la tienda lee productos de la API.

**Impacto:** un producto que existe en la API pero no en el almacenamiento local puede mostrarse y agregarse, pero el checkout lo considera agotado. Si el mismo ID tiene datos locales antiguos, se valida y descuenta un stock que no es el del servidor. Además, cambios de producto hechos desde el panel no necesariamente actualizan el catálogo público.

**Corrección recomendada:** usar el backend como única fuente de verdad para catálogo, validación/reserva de inventario y confirmación de compra; el servidor debe recalcular precios, descuentos y stock al confirmar.

### Alta: las rutas administrativas no comprueban rol

Las rutas `/admin/*` en [App.jsx](src/App.jsx#L84) montan directamente las páginas administrativas, sin una ruta protegida ni comprobación de rol en el cliente.

**Impacto:** una persona puede abrir directamente las pantallas administrativas. Un guard visual no sustituye autorización: cada endpoint de escritura/lectura administrativa también debe validar el rol en el backend.

**Corrección recomendada:** añadir protección de rutas para la experiencia de usuario y autorización obligatoria en el servidor. No confiar en `usuarioActual` de `localStorage` como credencial.

### Alta para producción: pago, órdenes y despacho son simulados/locales

El carrito ofrece “Simular pago aprobado/rechazado” en [Carrito.jsx](src/pages/tienda/Carrito.jsx#L307). La compra se registra en `localStorage` en [compras.js](src/assets/js/tienda/compras.js#L30), y el propio flujo deja indicado que el cálculo de despacho es de prueba en [useCarrito.js](src/assets/js/tienda/useCarrito.js#L219).

**Impacto:** no se procesa dinero, no existe una orden central compartida entre dispositivos y el precio de despacho no es una cotización real. Es aceptable para una demo, pero bloquea operar como tienda real.

**Corrección recomendada:** integrar un proveedor de pago con confirmación servidor-a-servidor, persistir órdenes en backend y obtener cotización/estado de despacho de un servicio real antes de habilitar ventas.

### Media: cerrar sesión deja los tokens y no revoca la sesión

La acción en [Usuario.jsx](src/pages/tienda/Usuario.jsx#L42) solo elimina `usuarioActual`. En cambio, [authService.js](src/services/authService.js#L48) ya implementa un `logout()` que revoca el refresh token y elimina también `tokens`, pero la página no lo usa.

**Impacto:** quedan credenciales de sesión en el almacenamiento del navegador tras cerrar sesión; el refresh token tampoco se revoca en el servidor.

**Corrección recomendada:** llamar `logout()` y limpiar estado de autenticación aun si el servidor no responde.

### Media: los enlaces de descuentos no aplican el filtro anunciado

La novedad “Descuentos en prendas seleccionadas” apunta a `/productos?descuento=25` en [useIndex.js](src/assets/js/tienda/useIndex.js#L24). La página de productos solo inicializa el filtro desde el parámetro `categoria` en [productos.jsx](src/pages/tienda/productos.jsx#L28); no lee `descuento`.

**Reproducción:** abrir `/productos?descuento=25`. Verificado en navegador: el selector “Rango de descuentos” queda en “Todos los descuentos”.

**Corrección recomendada:** inicializar `filtroDescuento` desde `URLSearchParams` y sincronizar el estado si cambia la URL.

### Media: el carrito pierde el destino al pedir inicio de sesión

Una visita sin sesión a `/carrito` se redirige a `/login` sin guardar la ruta de retorno en [useCarrito.js](src/assets/js/tienda/useCarrito.js#L99). Tras iniciar sesión, [Login.jsx](src/pages/tienda/Login.jsx#L67) navega al panel o a `/usuario`, no al carrito.

**Impacto:** un cliente puede agregar productos como invitado, pero al abrir el carrito debe volver a navegar manualmente; es un punto de abandono de compra.

**Corrección recomendada:** conservar `location` como destino (`state.from`) y volver a él después del login. Como alternativa de producto, permitir carrito y compra como invitado.

### Media: el formulario de contacto no entrega mensajes

El submit en [Contacto.jsx](src/pages/tienda/Contacto.jsx#L107) guarda el contenido solo en el `localStorage` del navegador en [Contacto.jsx](src/pages/tienda/Contacto.jsx#L138) y muestra “Tu mensaje quedó registrado”; no hay envío al backend ni bandeja administrativa. La misma interfaz avisa que no se envían correos reales.

**Impacto:** el mensaje no llega al negocio y tampoco se puede consultar desde otro dispositivo. Además, el resultado de `guardarJSON()` se ignora, por lo que un fallo de almacenamiento puede mostrarse como éxito.

**Corrección recomendada:** enviar el formulario a un endpoint y mostrar éxito solo si el servidor confirma la recepción; si se mantiene la demo local, presentar un error cuando falle el guardado.

### Media, condicional: autenticación depende de una variable no documentada

El cliente de autenticación construye su URL con `import.meta.env.VITE_API_URL` sin valor por defecto en [api.js](src/services/api.js#L1), mientras el catálogo sí define `http://localhost:8080` como fallback en [catalogoApi.js](src/services/catalogoApi.js#L2). El archivo [.env.example](.env.example) no documenta `VITE_API_URL`.

**Impacto:** en instalaciones sin esa variable, login y registro pueden fallar aunque las llamadas de catálogo usen una URL válida.

**Corrección recomendada:** documentar la variable y validar su presencia al iniciar, o compartir una configuración de URL coherente entre ambos clientes.

### Media, condicional: guardar una compra no es atómico

`registrarCompra()` escribe primero el historial general y después el del usuario en [compras.js](src/assets/js/tienda/compras.js#L69) y [compras.js](src/assets/js/tienda/compras.js#L92). Luego el checkout hace más escrituras en [useCarrito.js](src/assets/js/tienda/useCarrito.js#L475). Si una escritura posterior falla, el usuario ve un error aunque una parte de la compra ya quedó registrada; reintentar puede duplicar el registro.

**Impacto:** historial inconsistente y compras duplicadas cuando el almacenamiento falla o se queda sin cuota.

**Corrección recomendada:** mover la creación de órdenes a una operación transaccional del backend con clave de idempotencia. Para la demo local, guardar y validar el conjunto completo antes de informar éxito, con recuperación ante fallo parcial.

## Controles y animaciones

- No encontré botones visibles sin manejador ni enlaces `href="#"` en las vistas de tienda inspeccionadas. Los controles revisados navegan, envían formularios, cambian el carrusel o ejecutan una acción.
- Algunos controles funcionan solo como demo: pago, cálculo de despacho y contacto. Están etiquetados como simulación/no envío, pero no deben confundirse con funcionalidades operativas.
- No confirmé un bug reproducible de animaciones. [animaciones.js](src/assets/js/tienda/animaciones.js#L24) respeta `prefers-reduced-motion` y usa contextos que se revierten al desmontar; las tarjetas dinámicas tienen limpieza en [useAnimacionesProductos.js](src/assets/js/tienda/useAnimacionesProductos.js#L33). Faltan pruebas automatizadas de interacción entre carruseles, filtros y animaciones.

## Qué falta para una tienda de ropa

Prioridades sugeridas antes de producción:

1. Pago real, confirmación segura del servidor, prevención de doble cobro y órdenes persistidas.
2. Stock centralizado por producto y talla, reserva durante checkout y conciliación ante pagos rechazados/cancelados.
3. Envíos con cobertura, dirección validada, precio y plazo reales, seguimiento y estados del pedido.
4. Cambios y devoluciones con política visible y flujo de solicitud; especialmente importante para problemas de talla/ajuste.
5. Recuperación de contraseña y gestión de perfil/direcciones. En registro, el checkbox de términos no enlaza a un documento; agregar términos, privacidad y política de cambios/devoluciones accesibles.
6. Búsqueda y filtros por talla, disponibilidad y atributos de prenda; el catálogo actual filtra por categoría, color y descuento, pero no talla.
7. Mensajes de contacto entregados a una bandeja/correo real, además de confirmaciones de compra y despacho al cliente.

## Estado tras correcciones frontend

- Corregido: `/admin/*` y cuenta requieren perfil validado por `/auth/me`; administrador y vendedor tienen accesos distintos, y el vendedor queda en lectura de productos.
- Corregido: el cliente HTTP adjunta Bearer, rota refresh token al recibir `401`, y el logout revoca el refresh token y limpia la sesión local.
- Corregido: el login vuelve a la ruta solicitada y navbar/footer consultan la sesión validada.
- Corregido: el botón `+` del carrito consulta `GET /api/v1/productos/{id}` para verificar stock remoto, en lugar de exigir una copia local del producto.
- Corregido: se retiró el pago simulado que registraba órdenes y descontaba inventario en `localStorage`. El carrito explica que no se puede finalizar y no afirma que exista una compra.
- Conectado: el selector permite marcar el punto de entrega en un mapa Leaflet/OpenStreetMap y envía dirección y coordenadas a la cotización backend. La dirección se escribe manualmente; se debe confirmar que coincida con el marcador.
- Conectado: Vite usa un proxy `/api` en desarrollo para evitar CORS al correr en `5174`; el gateway no estaba activo al probar, así que la solicitud local devolvió `500`.
- Conectado: Home usa catálogo API; el filtro `?descuento=` se sincroniza con la URL; CRUD de productos/categorías/usuarios, detalle, stock crítico, dashboard y configuración de despacho usan los endpoints disponibles. Código, estado activo, IDs de región/comuna y variantes se envían según DTO. El color se escribe por producto; ya no hay paleta local.
- Corregido: se retiraron boletas/usuarios demo, el registro local de compras y el guardado local de contacto. Boletas/reportes/historial/contacto muestran que sus servicios aún no están disponibles.
- Corregido: la selección de destacados ya no escribe una selección local; la portada muestra productos del catálogo y la pantalla admin de destacados explica que falta soporte backend.
- Pendiente backend: no hay endpoints de checkout/boletas, historial de compras, pago, contacto ni destacados. Los contratos propuestos, con datos de entrada/salida y reglas de negocio, están en [CONTRATOS_BACKEND_PENDIENTES.md](docs/CONTRATOS_BACKEND_PENDIENTES.md); no se debe habilitar compra hasta implementar órdenes e integración de pago.
- Pendiente frontend menor: el punto se marca en mapa y la dirección se escribe manualmente; no hay búsqueda ni verificación automática de que ambos coincidan.

## Validación

- `pnpm test -- --run`: 8 archivos y 26 pruebas aprobadas en la última ejecución.
- `pnpm lint`: aprobado.
- `pnpm build`: aprobado; el bundle JavaScript continúa sobre el umbral de 500 kB.
- Navegador: ruta `/admin` sin sesión redirige a `/login`; Home y descuento por query funcionan con catálogo mock; la cotización funcionó con respuesta API mock. El Gateway respondió `401` sin credenciales, así que falta validar operaciones admin/cotización con un usuario real.
- Responsive: sin overflow horizontal en rutas públicas ni carrito/mapa a 320, 360, 375, 414, 768 y 1280 px.