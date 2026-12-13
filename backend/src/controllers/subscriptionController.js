import {
  validatePositiveIntId,
  validateSubscriptionFilters,
  validateSubscriptionPayload,
} from '../utils/validation.js';

export function createSubscriptionController(service) {
  return {
    async list(req, res, next) {
      try {
        const filters = validateSubscriptionFilters(req.query);
        const subscriptions = await service.listSubscriptions(filters);
        res.json({
          count: subscriptions.length,
          data: subscriptions,
        });
      } catch (err) {
        next(err);
      }
    },

    async getById(req, res, next) {
      try {
        const id = validatePositiveIntId(req.params.id);
        const subscription = await service.getSubscriptionById(id);
        res.json({ data: subscription });
      } catch (err) {
        next(err);
      }
    },

    async create(req, res, next) {
      try {
        const payload = validateSubscriptionPayload(req.body, { partial: false });
        const created = await service.createSubscription(payload);
        res.status(201).json({
          message: 'Subscription created successfully',
          data: created,
        });
      } catch (err) {
        next(err);
      }
    },

    async update(req, res, next) {
      try {
        const id = validatePositiveIntId(req.params.id);
        const payload = validateSubscriptionPayload(req.body, { partial: true });
        const updated = await service.updateSubscription(id, payload);
        res.json({
          message: 'Subscription updated successfully',
          data: updated,
        });
      } catch (err) {
        next(err);
      }
    },

    async updateStatus(req, res, next) {
      try {
        const id = validatePositiveIntId(req.params.id);
        const updated = await service.updateSubscriptionStatus(id, req.body?.status);
        res.json({
          message: 'Subscription status updated',
          data: updated,
        });
      } catch (err) {
        next(err);
      }
    },

    async renew(req, res, next) {
      try {
        const id = validatePositiveIntId(req.params.id);
        const result = await service.renewSubscription(id, req.body || {});
        res.json({
          message: 'Subscription renewed and next renewal date updated',
          data: result.subscription,
          payment: result.payment,
        });
      } catch (err) {
        next(err);
      }
    },

    async remove(req, res, next) {
      try {
        const id = validatePositiveIntId(req.params.id);
        const removed = await service.deleteSubscription(id);
        res.json({
          message: 'Subscription deleted successfully',
          data: removed,
        });
      } catch (err) {
        next(err);
      }
    },
  };
}
