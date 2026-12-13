import { Router } from 'express';

export function createAnalyticsRoutes(controller) {
  const router = Router();

  router.get('/dashboard/summary', controller.getDashboardSummary);
  router.get('/reports/monthly', controller.getMonthlyReport);
  router.get('/reminders', controller.getReminders);

  return router;
}
