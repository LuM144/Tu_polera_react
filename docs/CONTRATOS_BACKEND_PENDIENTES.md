# Contratos backend pendientes

Fecha: 2026-12-06

Este documento separa las integraciones ya existentes de las APIs que el frontend no puede terminar por falta de un controlador/contrato en backend. La base actual es el Gateway en `http://localhost:8080`; en desarrollo Vite reenvía `/api` al Gateway.

## Disponible y conectado desde frontend

- Catálogo público: `GET /api/v1/productos` y `GET /api/v1/categorias`.
- Administración: CRUD de `/api/v1/productos`, `/api/v1/categorias` y `/api/v1/usuarios`; las escrituras exigen `ADMINISTRADOR` en los servicios.
- Stock crítico: `GET /api/v1/productos/criticos`, requiere administrador.
- Despacho: `GET /api/v1/despacho/configuracion`, `PUT /api/v1/despacho/configuracion` y `POST /api/v1/despacho/cotizacion`; la cotización requiere `direccion`, `latitud` y `longitud`. El servidor calcula precio y distancia.
- Autenticación: login, refresh, logout y `/api/v1/auth/me`.

El frontend ya usa el stock remoto al aumentar cantidades, el CRUD de productos/categorías/usuarios, el panel de stock crítico y la configuración/cotización de despacho. El color de producto se escribe como texto; no se mantiene una paleta local.

## 1. Crear una orden

**Bloqueante para vender.** El Gateway tiene ruta `/api/v1/boletas/**`, pero sales-service no tiene controlador de compras/boletas implementado. Existe `CompraRequest`, aunque incluye `resultadoPago` enviado por el cliente; ese valor no debe usarse como confirmación de pago.

### Request propuesto

`POST /api/v1/boletas`, con JWT de cliente y una clave de idempotencia. Puede conservarse `claveIdempotencia` en el body, como en el DTO existente:

```json
{
  "claveIdempotencia": "uuid-generado-por-el-cliente",
  "items": [
    { "productoId": 123, "talla": "M", "cantidad": 2 }
  ],
  "destino": {
    "direccion": "Av. Providencia 1234, Providencia, Santiago",
    "latitud": -33.4251,
    "longitud": -70.6167
  }
}
```

No aceptar desde el navegador `precio`, `descuento`, `subtotal`, `envio`, `total`, `usuarioId`, `estado` ni un resultado de pago aprobado/rechazado. La identidad debe salir del JWT.

### Trabajo que debe hacer el backend

1. Validar usuario activo, producto activo, talla, cantidad y cobertura del destino.
2. Obtener precio/descuento vigentes desde catálogo y calcular subtotales/total en servidor.
3. Cotizar despacho con la dirección/coordenadas recibidas usando la configuración vigente.
4. Reservar o descontar stock por producto+talla mediante los endpoints internos de inventario; revertir si falla el proceso.
5. Persistir orden, comprador, dirección, desglose de precios y snapshots de productos.
6. Garantizar idempotencia: repetir la misma clave no crea una segunda orden ni descuenta stock otra vez.
7. Definir estados claros; nunca marcar una orden como pagada porque el frontend diga que el pago fue aprobado.

### Response propuesta

`201 Created`, con un DTO estable, por ejemplo:

```json
{
  "id": 812,
  "numero": "BOL-000812",
  "estado": "PENDIENTE_PAGO",
  "fechaCreacion": "2026-12-06T20:00:00Z",
  "subtotal": 23980,
  "envio": 3620,
  "total": 27600,
  "moneda": "CLP",
  "items": [
    {
      "productoId": 123,
      "codigo": "POL-010",
      "nombre": "Polera básica",
      "talla": "M",
      "cantidad": 2,
      "precioUnitario": 11990,
      "descuento": 0,
      "subtotal": 23980
    }
  ],
  "despacho": {
    "direccion": "Av. Providencia 1234, Providencia, Santiago",
    "precio": 3620,
    "distanciaKm": 5.2
  }
}
```

Errores mínimos: `400` datos inválidos, `401` sesión ausente/expirada, `403` rol no permitido, `404` producto/talla inexistente, `409` falta de stock o conflicto de idempotencia y `422` destino sin cobertura.

## 2. Pago

El backend debe decidir si primero implementa órdenes pendientes o integra directamente un proveedor. Para un proveedor real, se necesitan:

- `POST /api/v1/boletas/{id}/pago`: devuelve referencia y URL/token de checkout del proveedor, nunca credenciales secretas.
- Webhook servidor-a-servidor del proveedor: valida firma, monto, moneda y referencia antes de cambiar el estado.
- Estados documentados: pendiente, pagada, rechazada, cancelada y reembolsada.
- Reversión/reserva de inventario y reglas de reintento definidas.

El frontend ya no tiene botones de pago simulado y mantiene el checkout deshabilitado hasta que exista este flujo.

## 3. Historial de compras

No hay endpoint implementado para que un cliente liste sus compras ni consulte su boleta.

- `GET /api/v1/boletas/mias?page=0&size=20`: devuelve compras del `sub` del JWT, paginadas.
- `GET /api/v1/boletas/{id}`: cliente solo puede consultar su propia orden; administrador puede consultar según política.
- El administrador necesita `GET /api/v1/boletas` con búsqueda por número/RUN/correo y filtro de estado.
- Respuesta de cada registro: id, número, fecha, estado, comprador, productos snapshot, subtotal, despacho y total.

El cliente no debe poder enviar un `usuarioId` para leer órdenes de otra persona.

## 4. Contacto

No existe endpoint de mensajes de contacto. Propuesta mínima:

`POST /api/v1/contacto/mensajes`, público con rate limit, recibe:

```json
{
  "nombre": "Ana",
  "apellido": "Pérez",
  "correo": "ana@example.com",
  "telefono": "+56912345678",
  "mensaje": "Consulta sobre tallas"
}
```

El backend valida longitud/formato, trata el contenido como texto plano, persiste el mensaje y genera una notificación interna. Devuelve `202 Accepted` o `201 Created` con `{ "id": 42, "estado": "RECIBIDO", "fechaRecepcion": "..." }`. Si administración debe responder desde la app, agregar una bandeja protegida de lectura/cambio de estado. El frontend no confirma envío ni guarda mensajes localmente mientras el endpoint no exista.

## 5. Productos destacados

`ProductoRequest` y `ProductoResponse` no tienen el campo `destacado` y no hay endpoint para esa selección. Elegir una de estas opciones:

- agregar `destacado: boolean` a request/response y permitir que solo administrador lo cambie; o
- exponer `PUT /api/v1/productos/destacados` con `{ "productoIds": [123, 456] }` y `GET /api/v1/productos/destacados` para Home.

Hasta entonces Home muestra productos del catálogo, sin marcar una selección local como si fuera compartida; la pantalla de administración de destacados queda deshabilitada con explicación.

## Seguridad y operación

- Los servicios ya validan JWT/roles, pero mantener la autorización del lado servidor como frontera real; el guard React solo controla navegación.
- Para endurecer el almacenamiento de refresh tokens, backend puede migrar a cookie `HttpOnly; Secure; SameSite` y definir protección CSRF; el contrato actual devuelve tokens JSON y el frontend los conserva en `localStorage`.
- En producción, configurar CORS con los orígenes reales. El proxy Vite evita CORS en desarrollo, no reemplaza la configuración del Gateway desplegado.
- Ejecutar pruebas de integración con Gateway + servicios + base de datos. El frontend no se pudo probar contra un backend activo en esta sesión; las pruebas nuevas mockean los contratos HTTP.
