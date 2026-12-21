# ShipNow · Mocking y carga de datos de prueba

**Programación Backend III: Testing y Escalabilidad** · Comisión 94930 · Preentrega 2

Macarena Ayelén Rosato

API REST con Node.js, Express y MongoDB. Permite registrar, listar y consultar usuarios y productos. El estado del producto se determina por el stock y las altas de usuarios reciben el rol común.

## Ejecución local

Requisitos: Node.js 22 o superior (probado con Node 24), npm y MongoDB en ejecución. Con MongoDB local se usa una base independiente llamada `shipnow_94930`. También se puede usar Atlas.

Desde la carpeta que contiene `package.json`, en PowerShell:

```powershell
npm ci
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm start
```

En Linux o macOS, usá `cp -n .env.example .env` en lugar de la segunda línea. Si usás Atlas, editá la URI en `.env` antes de iniciar. Para desarrollo con recarga automática: `npm run dev`.

| Variable obligatoria | Valor de ejemplo | Regla |
| --- | --- | --- |
| PORT | 8080 | Entero entre 1 y 65535 |
| NODE_ENV | development | development, test o production |
| MONGODB_URI | mongodb://127.0.0.1:27017/shipnow_94930 | Dirección MongoDB o MongoDB SRV |

La API escucha en http://127.0.0.1:8080 después de conectar a la base y preparar los índices. No se suben credenciales: `.env` se ignora y `.env.example` solo contiene datos de ejemplo. Las variables del sistema tienen prioridad sobre el archivo.

## Módulo 2 · Datos de prueba

Usá una base de desarrollo o de prueba. Con el archivo de ejemplo las rutas ya están activas. En `production` responden **404**. Los GET generan datos en memoria; el servidor normal requiere la conexión de MongoDB al arrancar.

| Método | Ruta | Resultado |
| --- | --- | --- |
| GET | /api/mocks/users?qty=2 | 200 · arreglo de dos personas, sin guardar |
| GET | /api/mocks/dataset?qty=3 | 200 · vista previa de tres pedidos con sus usuarios y entregas |
| POST | /api/mocks/seed?qty=10 | 201 · guarda solo diez usuarios en MongoDB |
| POST | /api/mocks/seed/dataset?qty=3 | 201 · guarda seis usuarios, tres pedidos y tres entregas |

En las cuatro rutas enviá únicamente `qty` en la URL, entero de 1 a 100, sin cuerpo. Una cantidad ausente, fraccionaria, repetida o fuera de rango devuelve **400**. Cada petición genera datos nuevos con correos únicos del dominio reservado `example.test`. Repetir un POST agrega otro lote.

### Probar en PowerShell

Con el servidor en ejecución, abrí otra terminal:

```powershell
$api = 'http://127.0.0.1:8080/api'
Invoke-RestMethod "$api/mocks/users?qty=2" | ConvertTo-Json -Depth 5
$lote = Invoke-RestMethod "$api/mocks/dataset?qty=3"
$lote | ConvertTo-Json -Depth 6
```

La primera vista devuelve un arreglo con `nombre`, `email` y `rol`. Alterna cliente y repartidor. El controlador traduce los campos internos `name` y `role` y los roles `user` y `driver` para respetar el formato de la consigna. El lote completo expone la estructura de los modelos:

- Por pedido se generan un cliente y un repartidor en `users`. El pedido en `orders` apunta al cliente por `userId`, incluye dirección y prioridad normal o alta.
- Cada entrega en `deliveries` referencia un único pedido por `orderId`. Los casos rotan entre en tránsito, pendiente y entregado. Un pendiente queda sin asignar (`driverId: null`); los otros apuntan a un usuario repartidor del lote.

Para guardar datos, ejecutá los POST de forma independiente:

```powershell
Invoke-RestMethod "$api/mocks/seed?qty=10" -Method Post | ConvertTo-Json
Invoke-RestMethod "$api/mocks/seed/dataset?qty=3" -Method Post | ConvertTo-Json -Depth 5
(Invoke-RestMethod "$api/users?limit=100").data
```

La primera respuesta es `{"insertados":10,"coleccion":"usuarios"}` (la colección física es `users`). La segunda es `{"insertados":{"users":6,"orders":3,"deliveries":3}}`. En MongoDB Compass podés comprobar las tres colecciones filtrando por el mismo valor de `mockBatch`.

El servicio arma las relaciones en memoria con las constantes del dominio. El repositorio guarda usuarios antes de pedidos y pedidos antes de entregas. Si una inserción falla, intenta quitar solo ese lote en orden inverso. Es una compensación para MongoDB local, no una transacción atómica: si se pierde la conexión durante la limpieza, revisá el lote en Compass.

## Endpoints del módulo 1

| Método | Ruta | Resultado |
| --- | --- | --- |
| POST | /api/products | 201 · crea un producto |
| GET | /api/products | 200 · lista productos, incluidos los que no tienen stock |
| GET | /api/products/:id | 200 · consulta un producto |
| POST | /api/users | 201 · registra un usuario |
| GET | /api/users | 200 · lista usuarios |
| GET | /api/users/:id | 200 · consulta un usuario |

Los listados aceptan `?page=1&limit=20` por defecto. El máximo es 100 por página. Una consulta sin resultados devuelve un arreglo vacío en `data`.

### Ejemplo reproducible

Con el servidor activo, abrí otra terminal PowerShell:

```powershell
$api = 'http://127.0.0.1:8080/api'
$producto = Invoke-RestMethod "$api/products" -Method Post -ContentType 'application/json' -Body '{"name":"Caja","price":1500,"stock":0}'
$producto.data
Invoke-RestMethod "$api/products/$($producto.data._id)"
Invoke-RestMethod "$api/products?page=1&limit=5"

$usuario = Invoke-RestMethod "$api/users" -Method Post -ContentType 'application/json' -Body '{"name":"Ana","email":"ANA@example.com"}'
$usuario.data
Invoke-RestMethod "$api/users/$($usuario.data._id)"
Invoke-RestMethod "$api/users"
```

La caja queda en `out_of_stock`; con stock positivo queda en `available`. El correo se guarda como `ana@example.com` y el rol es `user`. Repetir el alta del mismo correo devuelve **409**. No se aceptan los campos `role` ni `status` en las altas.

Los errores incluyen el campo `error`. Un precio negativo, un stock fraccionario o un ID mal formado devuelven **400**. Un ID válido sin registro devuelve **404**. El límite del cuerpo JSON es 100 KB. Esta etapa no incluye autenticación.

## Decisiones de arquitectura

El recorrido de una solicitud es **Router → Controller → Service → Repository → Model**.

- **Router** conecta cada método y ruta con su controlador.
- **Controller** lee parámetros y cuerpo HTTP y responde con el código y los datos. El manejador de errores de Express traduce las excepciones a respuestas HTTP.
- **Service** valida los datos y toma decisiones del dominio. Por ejemplo, calcula el estado del producto a partir del stock en vez de confiar en un estado enviado por el cliente.
- **Repository** concentra las consultas a Mongoose, selecciona campos, ordena y pagina. La unicidad del correo se garantiza con un índice, incluso ante dos altas simultáneas. El repositorio informa la colisión y el servicio decide que es un conflicto.
- **Model** declara el esquema y sus restricciones. El inicio y cierre de la conexión están en `src/repositories/database.js`.

Si se cambia la base de datos, cambia cómo se consulta y persiste; la regla del stock sigue siendo la misma. Por eso el servicio no importa modelos y el repositorio no decide el estado ni el rol.

La configuración se carga y valida en `src/config/env.config.js` y se exporta desde `src/config/index.js`. Las constantes congeladas se definen en `src/constants/index.js` y se reexportan desde `src/utils/constants.js`. Cada valor se define una sola vez.

## Verificación

- `npm test`: comprueba el arranque, las constantes y los rechazos HTTP, los esquemas y las relaciones de los mocks sin necesitar MongoDB.
- Para probar el fallo de inicio, quitá temporalmente la línea MONGODB_URI del archivo local, sin tener esa variable exportada en la terminal. Al ejecutar `npm start` debe aparecer **Falta la variable obligatoria MONGODB_URI** y el servidor no debe abrir el puerto. Restaurá la línea para volver a arrancar.
- `npm run test:integration` requiere MongoDB. En Windows, desde PowerShell, ejecutá el siguiente comando en un proceso separado para no cambiar tu configuración habitual:

```powershell
cmd /c "set NODE_ENV=test&& set PORT=8080&& set MONGODB_URI=mongodb://127.0.0.1:27017/shipnow_94930_test&& npm run test:integration"
```

La integración exige entorno de prueba y nombre de base terminado en `_test`. Usá una base exclusiva: cada ejecución exitosa agrega dos productos, 23 usuarios, seis pedidos y seis entregas. Verifica que las vistas no escriban, que dos cargas se acumulen y que un lote fallido se revierta sin afectar los anteriores. Comprueba las altas, las consultas por ID, la paginación y los errores 404 y 409.
