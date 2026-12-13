import { Router } from 'express';
import { createAnalyticsController } from '../controllers/analyticsController.js';
import { createHealthController } from '../controllers/healthController.js';
import { createSubscriptionController } from '../controllers/subscriptionController.js';
import { createAnalyticsRoutes } from './analyticsRoutes.js';
import { createHealthRoutes } from './healthRoutes.js';
import { createSubscriptionRoutes } from './subscriptionRoutes.js';

export function createApiRouter(service) {
  const router = Router();

  const healthController = createHealthController(service);
  const subscriptionController = createSubscriptionController(service);
  const analyticsController = createAnalyticsController(service);

  router.use('/health', createHealthRoutes(healthController));
  router.use('/subscriptions', createSubscriptionRoutes(subscriptionController));
  router.use('/', createAnalyticsRoutes(analyticsController));

  return router;
}
