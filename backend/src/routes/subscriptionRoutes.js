import { Router } from 'express';

export function createSubscriptionRoutes(controller) {
  const router = Router();

  router.get('/', controller.list);
  router.get('/:id', controller.getById);
  router.post('/', controller.create);
  router.put('/:id', controller.update);
  router.patch('/:id/status', controller.updateStatus);
  router.post('/:id/renew', controller.renew);
  router.delete('/:id', controller.remove);

  return router;
}
