const axios = require('axios');
const https = require('https');
const config = require('../config/env');
const logger = require('../utils/logger');

class UbiquitiClient {
  constructor() {
    this.config = config.ubiquiti;
    this.session = null;
    this.baseURL = `${this.config.controllerUrl}/api/${this.config.apiVersion}`;
    
    // Sistema de caché para UniFi Cloud
    this.cache = new Map();
    this.cacheTimestamps = new Map();
    
    // Sistema de rate limiting
    this.requestCount = 0;
    this.lastResetTime = Date.now();
    
    // Configurar axios con SSL personalizado
    this.axiosInstance = axios.create({
      baseURL: this.baseURL,
      timeout: this.config.timeout,
      httpsAgent: new https.Agent({
        rejectUnauthorized: this.config.verifySSL,
        cert: this.config.sslCertPath
      })
    });

    // Interceptor para logging
    this.axiosInstance.interceptors.request.use(
      (config) => {
        if (this.config.debug) {
          logger.debug('Request:', {
            method: config.method,
            url: config.url,
            data: config.data
          });
        }
        return config;
      },
      (error) => {
        logger.error('Request error:', error);
        return Promise.reject(error);
      }
    );

    this.axiosInstance.interceptors.response.use(
      (response) => {
        if (this.config.debug) {
          logger.debug('Response:', {
            status: response.status,
            url: response.config.url,
            data: response.data
          });
        }
        return response;
      },
      (error) => {
        logger.error('Response error:', {
          status: error.response?.status,
          url: error.config?.url,
          message: error.message
        });
        return Promise.reject(error);
      }
    );
  }

  async login() {
    try {
      logger.info('Iniciando sesión en UniFi Cloud...');
      
      let loginData = {
        username: this.config.username,
        password: this.config.password
      };

      // Si está habilitado 2FA, agregar el código
      if (this.config.twoFactorEnabled && this.config.twoFactorSecret) {
        const totp = require('totp-generator');
        const twoFactorCode = totp(this.config.twoFactorSecret);
        loginData.twoFactorCode = twoFactorCode;
      }

      // Para UniFi Cloud, usar el endpoint correcto
      const loginEndpoint = this.config.cloudMode ? '/api/auth/login' : '/login';
      
      const response = await this.axiosInstance.post(loginEndpoint, loginData);
      
      if (response.data && response.data.meta && response.data.meta.rc === 'ok') {
        this.session = response.headers['set-cookie'];
        logger.info('Sesión iniciada exitosamente en UniFi Cloud');
        return true;
      } else {
        throw new Error('Credenciales inválidas');
      }
    } catch (error) {
      logger.error('Error al iniciar sesión:', error.message);
      throw error;
    }
  }

  async logout() {
    try {
      if (this.session) {
        await this.axiosInstance.post('/logout');
        this.session = null;
        logger.info('Sesión cerrada exitosamente');
      }
    } catch (error) {
      logger.error('Error al cerrar sesión:', error.message);
    }
  }

  async makeRequest(endpoint, method = 'GET', data = null, useCache = true) {
    try {
      // Verificar caché para requests GET
      if (method === 'GET' && useCache && this.config.cacheEnabled) {
        const cacheKey = `${method}:${endpoint}`;
        const cachedData = this.getFromCache(cacheKey);
        if (cachedData) {
          logger.debug(`Usando datos en caché para: ${endpoint}`);
          return cachedData;
        }
      }

      // Rate limiting para UniFi Cloud
      if (this.config.cloudMode) {
        await this.checkRateLimit();
      }

      if (!this.session) {
        await this.login();
      }

      const config = {
        method,
        url: endpoint,
        headers: {
          'Cookie': this.session.join('; ')
        }
      };

      if (data) {
        config.data = data;
      }

      const response = await this.axiosInstance(config);
      
      // Guardar en caché para requests GET exitosos
      if (method === 'GET' && useCache && this.config.cacheEnabled) {
        const cacheKey = `${method}:${endpoint}`;
        this.setCache(cacheKey, response.data);
      }

      return response.data;
    } catch (error) {
      if (error.response && error.response.status === 401) {
        logger.warn('Sesión expirada, reintentando login...');
        this.session = null;
        return this.makeRequest(endpoint, method, data, useCache);
      }
      throw error;
    }
  }

  // Métodos para manejo de caché
  getFromCache(key) {
    const timestamp = this.cacheTimestamps.get(key);
    if (timestamp && Date.now() - timestamp < this.config.cacheTTL) {
      return this.cache.get(key);
    }
    // Limpiar caché expirado
    this.cache.delete(key);
    this.cacheTimestamps.delete(key);
    return null;
  }

  setCache(key, data) {
    this.cache.set(key, data);
    this.cacheTimestamps.set(key, Date.now());
  }

  clearCache() {
    this.cache.clear();
    this.cacheTimestamps.clear();
  }

  // Método para rate limiting
  async checkRateLimit() {
    const now = Date.now();
    
    // Resetear contador si ha pasado la ventana de tiempo
    if (now - this.lastResetTime > this.config.rateLimitWindow) {
      this.requestCount = 0;
      this.lastResetTime = now;
    }

    // Verificar si hemos excedido el límite
    if (this.requestCount >= this.config.rateLimitRequests) {
      const waitTime = this.config.rateLimitWindow - (now - this.lastResetTime);
      logger.warn(`Rate limit alcanzado. Esperando ${waitTime}ms...`);
      await new Promise(resolve => setTimeout(resolve, waitTime));
      this.requestCount = 0;
      this.lastResetTime = Date.now();
    }

    this.requestCount++;
  }

  // Métodos específicos para diferentes endpoints de la API
  async getDevices() {
    return this.makeRequest(`/s/${this.config.site}/stat/device`);
  }

  async getClients() {
    return this.makeRequest(`/s/${this.config.site}/stat/sta`);
  }

  async getSites() {
    return this.makeRequest('/self/sites');
  }

  async getSystemInfo() {
    return this.makeRequest('/s/default/stat/sysinfo');
  }

  async getNetworkHealth() {
    return this.makeRequest(`/s/${this.config.site}/stat/health`);
  }

  async getEvents() {
    return this.makeRequest(`/s/${this.config.site}/stat/event`);
  }

  async getAlarms() {
    return this.makeRequest(`/s/${this.config.site}/stat/alarm`);
  }

  // Método para obtener estadísticas de un dispositivo específico
  async getDeviceStats(macAddress) {
    return this.makeRequest(`/s/${this.config.site}/stat/device/${macAddress}`);
  }

  // Método para obtener estadísticas de un cliente específico
  async getClientStats(macAddress) {
    return this.makeRequest(`/s/${this.config.site}/stat/user/${macAddress}`);
  }
}

module.exports = UbiquitiClient;
