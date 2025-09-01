const UbiquitiClient = require('../src/services/UbiquitiClient');
const logger = require('../src/utils/logger');

/**
 * Ejemplo de script personalizado para monitoreo de Ubiquiti
 * Este script muestra cómo usar el cliente para crear tu propio sistema de monitoreo
 */

class UbiquitiMonitor {
  constructor() {
    this.client = new UbiquitiClient();
    this.stats = {
      lastCheck: null,
      deviceCount: 0,
      clientCount: 0,
      alerts: []
    };
  }

  async checkSystemHealth() {
    try {
      logger.info('=== Iniciando verificación de salud del sistema ===');
      
      // Obtener información básica del sistema
      const systemInfo = await this.client.getSystemInfo();
      logger.info('Información del sistema:', {
        version: systemInfo.data?.[0]?.version,
        uptime: systemInfo.data?.[0]?.uptime,
        loadavg: systemInfo.data?.[0]?.loadavg
      });

      // Verificar dispositivos
      const devices = await this.client.getDevices();
      const onlineDevices = devices.data?.filter(d => d.state === 1) || [];
      const offlineDevices = devices.data?.filter(d => d.state === 0) || [];
      
      this.stats.deviceCount = devices.data?.length || 0;
      
      logger.info('Estado de dispositivos:', {
        total: this.stats.deviceCount,
        online: onlineDevices.length,
        offline: offlineDevices.length
      });

      // Alertar sobre dispositivos offline
      if (offlineDevices.length > 0) {
        const alert = {
          type: 'DEVICE_OFFLINE',
          devices: offlineDevices.map(d => ({ name: d.name, mac: d.mac })),
          timestamp: new Date()
        };
        this.stats.alerts.push(alert);
        logger.warn('Dispositivos offline detectados:', alert);
      }

      // Verificar clientes conectados
      const clients = await this.client.getClients();
      this.stats.clientCount = clients.data?.length || 0;
      
      logger.info('Clientes conectados:', {
        total: this.stats.clientCount,
        active: clients.data?.filter(c => c.is_guest === false).length || 0,
        guests: clients.data?.filter(c => c.is_guest === true).length || 0
      });

      // Verificar salud de la red
      const health = await this.client.getNetworkHealth();
      const networkStatus = health.data?.[0]?.status || 'unknown';
      
      logger.info('Salud de la red:', {
        status: networkStatus,
        score: health.data?.[0]?.score || 0
      });

      // Verificar alarmas recientes
      const alarms = await this.client.getAlarms();
      const recentAlarms = alarms.data?.filter(a => {
        const alarmTime = new Date(a.time * 1000);
        const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
        return alarmTime > oneHourAgo;
      }) || [];

      if (recentAlarms.length > 0) {
        const alert = {
          type: 'RECENT_ALARMS',
          alarms: recentAlarms.map(a => ({ message: a.msg, time: new Date(a.time * 1000) })),
          timestamp: new Date()
        };
        this.stats.alerts.push(alert);
        logger.warn('Alarmas recientes detectadas:', alert);
      }

      this.stats.lastCheck = new Date();
      
      // Generar resumen
      this.generateSummary();
      
    } catch (error) {
      logger.error('Error en verificación de salud:', error.message);
      throw error;
    }
  }

  generateSummary() {
    const summary = {
      timestamp: this.stats.lastCheck,
      devices: {
        total: this.stats.deviceCount,
        status: this.stats.deviceCount > 0 ? 'OK' : 'WARNING'
      },
      clients: {
        total: this.stats.clientCount,
        status: this.stats.clientCount > 0 ? 'OK' : 'INFO'
      },
      alerts: {
        count: this.stats.alerts.length,
        recent: this.stats.alerts.filter(a => {
          const oneHourAgo = new Date(Date.now() - 60 * 60 * 1000);
          return a.timestamp > oneHourAgo;
        }).length
      }
    };

    logger.info('=== Resumen del sistema ===', summary);
    return summary;
  }

  async getDetailedDeviceInfo(macAddress) {
    try {
      const deviceStats = await this.client.getDeviceStats(macAddress);
      logger.info(`Estadísticas detalladas del dispositivo ${macAddress}:`, deviceStats);
      return deviceStats;
    } catch (error) {
      logger.error(`Error obteniendo estadísticas del dispositivo ${macAddress}:`, error.message);
      throw error;
    }
  }

  async getDetailedClientInfo(macAddress) {
    try {
      const clientStats = await this.client.getClientStats(macAddress);
      logger.info(`Estadísticas detalladas del cliente ${macAddress}:`, clientStats);
      return clientStats;
    } catch (error) {
      logger.error(`Error obteniendo estadísticas del cliente ${macAddress}:`, error.message);
      throw error;
    }
  }

  async startContinuousMonitoring(intervalMinutes = 5) {
    logger.info(`Iniciando monitoreo continuo cada ${intervalMinutes} minutos...`);
    
    // Ejecutar verificación inicial
    await this.checkSystemHealth();
    
    // Configurar intervalo
    setInterval(async () => {
      try {
        await this.checkSystemHealth();
      } catch (error) {
        logger.error('Error en monitoreo continuo:', error.message);
      }
    }, intervalMinutes * 60 * 1000);
  }

  async cleanup() {
    try {
      await this.client.logout();
      logger.info('Monitoreo finalizado y sesión cerrada');
    } catch (error) {
      logger.error('Error al limpiar recursos:', error.message);
    }
  }
}

// Ejemplo de uso
async function runExample() {
  const monitor = new UbiquitiMonitor();
  
  try {
    // Ejecutar una verificación única
    await monitor.checkSystemHealth();
    
    // O iniciar monitoreo continuo
    // await monitor.startContinuousMonitoring(10); // Cada 10 minutos
    
  } catch (error) {
    logger.error('Error en ejemplo:', error.message);
  } finally {
    await monitor.cleanup();
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  runExample();
}

module.exports = UbiquitiMonitor;
