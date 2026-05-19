# Wild Rydes — Aplicación Serverless en AWS

Actividad universitaria: aplicación web sin servidor usando **AWS Lambda + API Gateway + DynamoDB + Cognito**, sobre cuenta de **AWS Learner Lab**. El frontend corre local con `python -m http.server`.

## Stack

- **Frontend**: HTML + CSS + JS vanilla, librería `amazon-cognito-identity-js` desde CDN, mapas con Leaflet + OpenStreetMap.
- **Auth**: Amazon Cognito User Pool (SPA, sin Client Secret).
- **API**: Amazon API Gateway (REST) con autorizador Cognito.
- **Compute**: AWS Lambda Node.js 20.x, rol `LabRole` (Learner Lab no permite crear roles IAM).
- **DB**: Amazon DynamoDB tabla `Rides` (partition key `RideId`).

## Estructura

```
actaws/
├── wildrydes-site/         # Frontend (5 páginas + CSS + config)
│   ├── index.html
│   ├── register.html
│   ├── verify.html
│   ├── signin.html
│   ├── ride.html
│   ├── css/styles.css
│   └── js/config.js        # IDs de Cognito + Invoke URL de API Gateway
├── lambda/
│   ├── index.mjs           # función RequestUnicorn
│   └── test-event.json     # evento de prueba (esperado: 201)
├── wildrydes-postman.json  # colección Postman lista para importar
├── GUIA_AWS.md             # guía paso a paso de toda la configuración AWS
└── README.md               # este archivo
```

## Cómo correrlo

1. Sigue [`GUIA_AWS.md`](./GUIA_AWS.md) para configurar Cognito, DynamoDB, Lambda y API Gateway.
2. Pega los IDs en `wildrydes-site/js/config.js`.
3. Levanta el frontend:
   ```bash
   cd wildrydes-site
   python3 -m http.server 8080
   ```
4. Abre `http://localhost:8080` → registrarse → verificar → iniciar sesión → pedir unicornio.

## Lecciones aprendidas

- En el Learner Lab usa **`LabRole`** como rol de ejecución de Lambda (no se pueden crear roles IAM nuevos).
- En Cognito crea el App Client como **SPA** para que no genere Client Secret.
- Después de habilitar CORS o cambiar el autorizador en API Gateway, **redespliega el stage `prod`** o los cambios no surten efecto.
