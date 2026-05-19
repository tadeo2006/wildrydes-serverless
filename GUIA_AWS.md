# Guía paso a paso — Wild Rydes Serverless (AWS Learner Lab)

Esta guía asume que ya iniciaste sesión en **AWS Learner Lab** y estás en la consola de AWS (botón "AWS"). Región sugerida: **us-east-1**.

---

## 0. Estructura del proyecto

```
actaws/
├── wildrydes-site/        # Frontend (corre local con python -m http.server 8080)
│   ├── index.html
│   ├── register.html
│   ├── verify.html
│   ├── signin.html
│   ├── ride.html
│   ├── css/styles.css
│   └── js/config.js       # <-- aquí pegas las credenciales de AWS
├── lambda/
│   ├── index.mjs          # código de la función Lambda
│   └── test-event.json    # evento de prueba para Lambda
└── GUIA_AWS.md            # este archivo
```

Vas a configurar AWS en este orden: **Cognito → DynamoDB → Lambda → API Gateway → conectar frontend → Postman**.

---

## 1. Amazon Cognito (User Pool)

1. Consola AWS → buscar **Cognito** → "Crear grupo de usuarios".
2. **Tipo de aplicación**: selecciona **"Aplicación de una sola página (SPA)"**.
   ⚠️ Esto es clave: evita que se genere _Client Secret_ (si lo genera, el frontend romperá).
3. **Nombre de la aplicación**: `WildRydesWebApp`.
4. **Opciones de inicio de sesión**: marca **"Correo electrónico"**.
5. **Atributos requeridos para el registro**: deja `email` (por defecto).
6. **URL de retorno**: `http://localhost:8080`.
7. Resto: valores predeterminados → **Crear grupo de usuarios**.
8. Una vez creado, anota dos valores que vas a pegar en `wildrydes-site/js/config.js`:
   - **User pool ID**: ej. `us-east-1_XXXXXXXXX`
   - **Client ID**: pestaña "Integración de la aplicación" → "Clientes de aplicación" → ID que aparece (sin secret).

Pégalos en `wildrydes-site/js/config.js`:

```js
window._config = {
  cognito: {
    userPoolId: "us-east-1_XXXXXXXXX",
    userPoolClientId: "xxxxxxxxxxxxxxxxxxxxxxxxxx",
    region: "us-east-1",
  },
  api: {
    invokeUrl: "PONER_INVOKE_URL", // lo llenarás en el paso 4
  },
};
```

---

## 2. Amazon DynamoDB (tabla Rides)

1. Consola → **DynamoDB** → "Crear tabla".
2. **Nombre de la tabla**: `Rides` (exactamente, mayúscula inicial).
3. **Clave de partición**: `RideId`, tipo **String**.
4. Resto: configuración **predeterminada** → **Crear tabla**.
5. Cuando la tabla diga _Activa_, copia el **ARN** (pestaña "Información adicional"). Te servirá si quieres revisar permisos. En Learner Lab `LabRole` ya tiene permisos para DynamoDB, así que no hay que tocarlo.

arn:aws:dynamodb:us-east-1:452794801349:table/Rides

---

## 3. AWS Lambda (RequestUnicorn)

> ⚠️ **Learner Lab no permite crear roles IAM nuevos.** Usaremos el rol preconfigurado **`LabRole`**.

1. Consola → **Lambda** → "Crear función" → **"Crear desde cero"**.
2. **Nombre**: `RequestUnicorn`.
3. **Runtime**: **Node.js 20.x** (o 22.x si está disponible).
4. **Arquitectura**: `x86_64`.
5. Expande **"Cambiar el rol de ejecución predeterminado"** → marca **"Usar un rol existente"** → selecciona **`LabRole`**.
6. **Crear función**.
7. En la pestaña **Código**:
   - Abre el archivo `index.mjs` que se generó.
   - Borra el contenido y **pega exactamente** el código de `lambda/index.mjs` de este proyecto.
   - Pulsa **Deploy** (Ctrl+Shift+U).
8. Prueba la función:
   - Pestaña **Test** → "Crear nuevo evento" → nombre `rideTest` → en el JSON pega el contenido de `lambda/test-event.json` → **Save**.
   - Pulsa **Test**.
   - Resultado esperado: `"statusCode": 201` y un cuerpo con `RideId`, `Unicorn`, `Eta`, `Rider`.
   - Si falla con `AccessDeniedException` sobre DynamoDB: verifica que el rol de ejecución sea `LabRole`.
   - Si falla con `ResourceNotFoundException`: verifica que la tabla se llame exactamente `Rides`.

---

## 4. API Gateway (REST API "WildRydes")

### 4.1 Crear la API

1. Consola → **API Gateway** → "Crear API".
2. Bajo **"REST API"** (no HTTP, no privada) → **Build**.
3. **API name**: `WildRydes`.
4. **Endpoint type**: `Regional`.
5. **Crear**.

### 4.2 Crear el autorizador Cognito

1. Menú izquierdo → **Authorizers** → **Create authorizer**.
2. **Name**: `WildRydes`.
3. **Type**: `Cognito`.
4. **Cognito user pool**: selecciona el que creaste (`WildRydesWebApp`).
5. **Token source**: `Authorization`.
6. **Create authorizer**.
7. (Opcional) **Test**: pega un idToken real para verificar.

### 4.3 Crear recurso `/ride` con CORS

1. Menú izquierdo → **Resources** → botón **Create resource**.
2. **Resource name**: `ride` → marca **"Enable CORS"** → **Create resource**.

### 4.4 Crear método POST con Lambda Proxy

1. Selecciona el recurso `/ride` → **Create method** → **POST**.
2. **Integration type**: `Lambda`.
3. ✅ **Lambda proxy integration**: activado.
4. **Lambda function**: `RequestUnicorn` (región us-east-1).
5. **Create method**.

### 4.5 Aplicar el autorizador al método

1. Click en el método **POST** → pestaña **Method request** → **Edit**.
2. **Authorization**: selecciona `WildRydes` (Cognito).
3. **Save**.

### 4.6 Deploy

1. Botón **Deploy API** (arriba a la derecha).
2. **Stage**: _New stage_ → nombre `prod` → **Deploy**.
3. Copia la **Invoke URL** que se muestra (ej. `https://abc123.execute-api.us-east-1.amazonaws.com/prod`).
4. Pégala en `wildrydes-site/js/config.js` como `invokeUrl`.

---

## 5. Probar el flujo completo en el navegador

1. En la raíz del proyecto:
   ```bash
   cd wildrydes-site
   python3 -m http.server 8080
   ```
   (En Windows: `python -m http.server 8080`)
2. Abre `http://localhost:8080` en el navegador.
3. **Registrarse** → revisa tu correo → **verificar código** → **iniciar sesión** → te lleva a `ride.html`.
4. Haz clic en el mapa para fijar el punto de recogida → **Pedir unicornio**.
5. Si todo funcionó, ves el unicornio asignado y aparece un registro nuevo en DynamoDB → tabla `Rides` → pestaña "Explorar elementos de la tabla".

---

## 6. Probar con Postman

1. En el navegador, después de iniciar sesión, abre DevTools → Application → Local Storage → copia el valor de `idToken`.
2. En Postman:
   - **Method**: `POST`
   - **URL**: `{invokeUrl}/ride` (la Invoke URL de tu API + `/ride`).
   - **Headers**:
     - `Authorization`: _pegar el idToken_ (sin "Bearer ").
     - `Content-Type`: `application/json`.
   - **Body** → raw → JSON:
     ```json
     {
       "PickupLocation": {
         "Latitude": 47.6174755835663,
         "Longitude": -122.28837066650185
       }
     }
     ```
   - Send.
3. **Esperado**: `201 Created` con `RideId`, `Unicorn`, `Eta`, `Rider`. Y un nuevo ítem en la tabla `Rides`.

---

## 7. Problemas conocidos y soluciones

| Problema                                         | Causa                                   | Solución                                                                                                |
| ------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------------------------- |
| Frontend devuelve `Unable to verify secret hash` | El App Client tiene Client Secret       | Recrea el cliente como **SPA** (sin secret).                                                            |
| Lambda da `AccessDeniedException` en DynamoDB    | Rol incorrecto                          | En la función Lambda → Configuración → Permisos → cambiar a `LabRole`.                                  |
| API Gateway devuelve `401 Unauthorized`          | Falta el autorizador o el header        | Verifica que **Method request → Authorization = WildRydes** y que mandes el `Authorization: <idToken>`. |
| Frontend dice "Falta configurar js/config.js"    | No pegaste los IDs                      | Edita `wildrydes-site/js/config.js`.                                                                    |
| CORS bloqueado                                   | No habilitaste CORS al crear el recurso | En el recurso `/ride` → "Enable CORS" → marcar `Authorization` y `Content-Type` → **Deploy de nuevo**.  |
| `ResourceNotFoundException` en Lambda            | Tabla mal nombrada                      | Debe llamarse `Rides` (con R mayúscula).                                                                |
| No puedo crear rol IAM                           | Restricción del Learner Lab             | Usa `LabRole` que ya existe.                                                                            |

---

## 8. Entrega final

- Toda la carpeta `actaws/` (frontend + Lambda + esta guía) está empaquetada en `wildrydes-entrega.zip` en la raíz del proyecto.
- Para regenerar el ZIP después de cambios:
  ```bash
  cd /home/ema/Desktop/TEC/6to_semestre
  zip -r actaws/wildrydes-entrega.zip actaws/ -x "actaws/wildrydes-entrega.zip"
  ```

¡Listo! 🦄
