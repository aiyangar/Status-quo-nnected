const UbiquitiClient = require('./services/UbiquitiClient');
const logger = require('./utils/logger');

async function main() {
  const client = new UbiquitiClient();
  
  try {
    logger.info('Iniciando aplicación de monitoreo Ubiquiti...');
    
    // Ejemplo: Obtener información del sistema
    logger.info('Obteniendo información del sistema...');
    const systemInfo = await client.getSystemInfo();
    logger.info('Información del sistema:', systemInfo);
    
    // Ejemplo: Obtener dispositivos
    logger.info('Obteniendo lista de dispositivos...');
    const devices = await client.getDevices();
    logger.info(`Encontrados ${devices.data?.length || 0} dispositivos`);
    
    // Ejemplo: Obtener clientes conectados
    logger.info('Obteniendo clientes conectados...');
    const clients = await client.getClients();
    logger.info(`Encontrados ${clients.data?.length || 0} clientes conectados`);
    
    // Ejemplo: Obtener salud de la red
    logger.info('Obteniendo salud de la red...');
    const health = await client.getNetworkHealth();
    logger.info('Salud de la red:', health);
    
    // Ejemplo: Obtener eventos recientes
    logger.info('Obteniendo eventos recientes...');
    const events = await client.getEvents();
    logger.info(`Encontrados ${events.data?.length || 0} eventos`);
    
    // Ejemplo: Obtener alarmas
    logger.info('Obteniendo alarmas...');
    const alarms = await client.getAlarms();
    logger.info(`Encontradas ${alarms.data?.length || 0} alarmas`);
    
    // Cerrar sesión al finalizar
    await client.logout();
    
  } catch (error) {
    logger.error('Error en la aplicación:', error.message);
    process.exit(1);
  }
}

// Función para monitoreo continuo
async function startMonitoring() {
  const client = new UbiquitiClient();
  
  try {
    logger.info('Iniciando monitoreo continuo...');
    
    // Ejecutar monitoreo cada 5 minutos
    setInterval(async () => {
      try {
        const devices = await client.getDevices();
        const clients = await client.getClients();
        const health = await client.getNetworkHealth();
        
        logger.info('Estado del sistema:', {
          dispositivos: devices.data?.length || 0,
          clientes: clients.data?.length || 0,
          salud: health.data?.[0]?.status || 'unknown'
        });
        
      } catch (error) {
        logger.error('Error en monitoreo:', error.message);
      }
    }, 5 * 60 * 1000); // 5 minutos
    
  } catch (error) {
    logger.error('Error al iniciar monitoreo:', error.message);
  }
}

// Ejecutar según el argumento de línea de comandos
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'monitor':
    startMonitoring();
    break;
  case 'test':
  default:
    main();
    break;
}
