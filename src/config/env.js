require('dotenv').config();

const config = {
  ubiquiti: {
    username: process.env.UBIQUITI_USERNAME,
    password: process.env.UBIQUITI_PASSWORD,
    controllerUrl: process.env.UBIQUITI_CONTROLLER_URL,
    apiVersion: process.env.UBIQUITI_API_VERSION || 'v2',
    site: process.env.UBIQUITI_SITE || 'default',
    verifySSL: process.env.UBIQUITI_VERIFY_SSL === 'true',
    sslCertPath: process.env.UBIQUITI_SSL_CERT_PATH,
    timeout: parseInt(process.env.UBIQUITI_TIMEOUT) || 60000,
    maxRetries: parseInt(process.env.UBIQUITI_MAX_RETRIES) || 3,
    retryDelay: parseInt(process.env.UBIQUITI_RETRY_DELAY) || 2000,
    debug: process.env.UBIQUITI_DEBUG === 'true',
    logLevel: process.env.UBIQUITI_LOG_LEVEL || 'INFO',
    
    // Configuración específica para UniFi Cloud
    cloudMode: process.env.UBIQUITI_CLOUD_MODE === 'true',
    cloudRegion: process.env.UBIQUITI_CLOUD_REGION || 'us',
    
    // Configuración de autenticación de dos factores
    twoFactorEnabled: process.env.UBIQUITI_2FA_ENABLED === 'true',
    twoFactorSecret: process.env.UBIQUITI_2FA_SECRET,
    
    // Configuración de rate limiting
    rateLimitRequests: parseInt(process.env.UBIQUITI_RATE_LIMIT_REQUESTS) || 100,
    rateLimitWindow: parseInt(process.env.UBIQUITI_RATE_LIMIT_WINDOW) || 60000,
    
    // Configuración de caché
    cacheEnabled: process.env.UBIQUITI_CACHE_ENABLED === 'true',
    cacheTTL: parseInt(process.env.UBIQUITI_CACHE_TTL) || 300000
  }
};

// Validar configuración requerida
const requiredFields = ['username', 'password', 'controllerUrl'];
for (const field of requiredFields) {
  if (!config.ubiquiti[field]) {
    throw new Error(`Configuración requerida faltante: UBIQUITI_${field.toUpperCase()}`);
  }
}

module.exports = config;
