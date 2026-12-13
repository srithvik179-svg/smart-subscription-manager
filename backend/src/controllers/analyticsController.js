export function createAnalyticsController(service) {
  return {
    async getDashboardSummary(req, res, next) {
      try {
        const upcomingDays = Number.parseInt(req.query.upcomingDays, 10) || 14;
        const summary = await service.getDashboardSummary({ upcomingDays });
        res.json({ data: summary });
      } catch (err) {
        next(err);
      }
    },

    async getMonthlyReport(req, res, next) {
      try {
        const months = Number.parseInt(req.query.months, 10) || 6;
        const report = await service.getMonthlyReport({ months });
        res.json({ data: report });
      } catch (err) {
        next(err);
      }
    },

    async getReminders(req, res, next) {
      try {
        const days = Number.parseInt(req.query.days, 10);
        const mode = req.query.mode === 'custom' ? 'custom' : 'window';
        const includeOverdue = req.query.includeOverdue !== 'false';
        const data = await service.getReminders({
          days: Number.isNaN(days) ? 14 : Math.max(0, Math.min(days, 365)),
          mode,
          includeOverdue,
        });
        res.json({ data });
      } catch (err) {
        next(err);
      }
    },
  };
}
