export function createHealthController(service) {
  return {
    async getHealth(_req, res) {
      try {
        const health = await service.checkHealth();
        res.status(200).json(health);
      } catch (err) {
        res.status(503).json({
          status: 'error',
          database: 'disconnected',
          message: err.message,
          timestamp: new Date().toISOString(),
        });
      }
    },
  };
}
