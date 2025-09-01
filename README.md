# Status Quo Nnected - Cliente API UniFi Cloud

Este proyecto proporciona una conexión robusta a la API de UniFi Cloud (unifi.ui.com) para monitorear dispositivos de red, clientes conectados y el estado general del sistema desde la nube.

## Características

- ✅ Conexión segura a UniFi Cloud (unifi.ui.com)
- ✅ Autenticación automática con manejo de sesiones
- ✅ Soporte para autenticación de dos factores (2FA)
- ✅ Logging completo con Winston
- ✅ Manejo de errores y reintentos automáticos
- ✅ Rate limiting para evitar límites de API
- ✅ Sistema de caché para optimizar rendimiento
- ✅ Configuración flexible mediante variables de entorno
- ✅ Monitoreo continuo en tiempo real
- ✅ Soporte para múltiples regiones de UniFi Cloud

## Instalación

1. **Clonar el repositorio:**
```bash
git clone <tu-repositorio>
cd status-quo-nnected
```

2. **Instalar dependencias:**
```bash
npm install
```

3. **Configurar variables de entorno:**
```bash
# Copiar el archivo de ejemplo
cp env.example .env

# Editar el archivo .env con tus credenciales
```

## Configuración

Edita el archivo `.env` con tus credenciales de UniFi Cloud:

```env
# Credenciales de UniFi Cloud
UBIQUITI_USERNAME=tu_email@ejemplo.com
UBIQUITI_PASSWORD=tu_contraseña

# URL de UniFi Cloud (no cambiar)
UBIQUITI_CONTROLLER_URL=https://unifi.ui.com

# Configuración de la API para UniFi Cloud
UBIQUITI_API_VERSION=v2
UBIQUITI_SITE=default

# Configuración de SSL para UniFi Cloud
UBIQUITI_VERIFY_SSL=true

# Configuración de timeout (aumentado para conexiones a la nube)
UBIQUITI_TIMEOUT=60

# Configuración de reintentos
UBIQUITI_MAX_RETRIES=3
UBIQUITI_RETRY_DELAY=2

# Configuración de logging
UBIQUITI_DEBUG=false
UBIQUITI_LOG_LEVEL=INFO

# Configuración específica para UniFi Cloud
UBIQUITI_CLOUD_MODE=true
UBIQUITI_CLOUD_REGION=us  # us, eu, ap, etc.

# Configuración de autenticación de dos factores (si aplica)
UBIQUITI_2FA_ENABLED=false
UBIQUITI_2FA_SECRET=

# Configuración de rate limiting para UniFi Cloud
UBIQUITI_RATE_LIMIT_REQUESTS=100
UBIQUITI_RATE_LIMIT_WINDOW=60000  # en milisegundos (1 minuto)

# Configuración de caché para reducir llamadas a la API
UBIQUITI_CACHE_ENABLED=true
UBIQUITI_CACHE_TTL=300000  # 5 minutos en milisegundos
```

## Uso

### Ejecutar una prueba de conexión:
```bash
npm start
# o
node src/index.js
```

### Ejecutar monitoreo continuo:
```bash
node src/index.js monitor
```

### Ejecutar en modo desarrollo:
```bash
npm run dev
```

## Estructura del Proyecto

```
src/
├── config/
│   └── env.js          # Configuración de variables de entorno
├── services/
│   └── UbiquitiClient.js # Cliente principal de la API
├── utils/
│   └── logger.js       # Sistema de logging
└── index.js            # Archivo principal de la aplicación

logs/                   # Directorio de logs (se crea automáticamente)
├── error.log
└── combined.log
```

## API del Cliente

### Métodos Disponibles

```javascript
const client = new UbiquitiClient();

// Información del sistema
await client.getSystemInfo();

// Dispositivos de red
await client.getDevices();

// Clientes conectados
await client.getClients();

// Sitios disponibles
await client.getSites();

// Salud de la red
await client.getNetworkHealth();

// Eventos del sistema
await client.getEvents();

// Alarmas activas
await client.getAlarms();

// Estadísticas de dispositivo específico
await client.getDeviceStats('mac-address');

// Estadísticas de cliente específico
await client.getClientStats('mac-address');
```

## Logging

El sistema utiliza Winston para logging con los siguientes niveles:
- `ERROR`: Errores críticos
- `WARN`: Advertencias
- `INFO`: Información general
- `DEBUG`: Información detallada (solo en modo debug)

Los logs se guardan en:
- `logs/error.log`: Solo errores
- `logs/combined.log`: Todos los logs

## Manejo de Errores

El cliente maneja automáticamente:
- Sesiones expiradas (re-login automático)
- Errores de red con reintentos
- Timeouts configurables
- Errores de SSL

## Seguridad

- Las credenciales se almacenan en variables de entorno
- Soporte para certificados SSL personalizados
- Manejo seguro de cookies de sesión
- Logging sin información sensible

## Configuración para UniFi Cloud

### Autenticación de Dos Factores (2FA)
Si tienes habilitado 2FA en tu cuenta de UniFi Cloud:

1. Obtén tu secreto 2FA desde la configuración de tu cuenta
2. Configura las variables:
```env
UBIQUITI_2FA_ENABLED=true
UBIQUITI_2FA_SECRET=tu_secreto_2fa
```

### Rate Limiting
UniFi Cloud tiene límites de API. El cliente maneja esto automáticamente, pero puedes ajustar:
```env
UBIQUITI_RATE_LIMIT_REQUESTS=100  # Máximo 100 requests por minuto
UBIQUITI_RATE_LIMIT_WINDOW=60000  # Ventana de 1 minuto
```

### Caché
Para optimizar el rendimiento, el cliente usa caché:
```env
UBIQUITI_CACHE_ENABLED=true
UBIQUITI_CACHE_TTL=300000  # 5 minutos
```

## Troubleshooting

### Error de conexión a UniFi Cloud
- Verifica que tu cuenta tenga acceso a UniFi Cloud
- Asegúrate de que tu dispositivo esté registrado en UniFi Cloud
- Verifica la región configurada: `UBIQUITI_CLOUD_REGION=us`

### Error de autenticación
- Verifica que las credenciales sean correctas
- Si usas 2FA, asegúrate de que el secreto sea válido
- Verifica que tu cuenta tenga permisos de API

### Error de rate limiting
Si ves errores de rate limiting:
```env
UBIQUITI_RATE_LIMIT_REQUESTS=50  # Reducir el número de requests
UBIQUITI_RATE_LIMIT_WINDOW=120000  # Aumentar la ventana de tiempo
```

### Error de timeout
Para conexiones lentas a UniFi Cloud:
```env
UBIQUITI_TIMEOUT=120  # Aumentar timeout a 2 minutos
```

## Contribuir

1. Fork el proyecto
2. Crea una rama para tu feature (`git checkout -b feature/AmazingFeature`)
3. Commit tus cambios (`git commit -m 'Add some AmazingFeature'`)
4. Push a la rama (`git push origin feature/AmazingFeature`)
5. Abre un Pull Request

## Licencia

Este proyecto está bajo la Licencia MIT. Ver el archivo `LICENSE` para más detalles.
