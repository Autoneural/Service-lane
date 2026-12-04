import { Router } from 'express';
import { attachUser, requireAuth } from '../../auth';
import { adminAuthRouter } from './auth';
import { adminDashboardRouter } from './dashboard';
import { adminOrdersRouter } from './orders';
import { adminCrmRouter } from './crm';
import { adminPaymentsRouter } from './payments';
import { adminServicesRouter, adminSettingsRouter } from './management';
import { adminSheetsRouter } from './sheets';

/**
 * All /api/admin/* endpoints. Auth is enforced once, after the
 * login router; each child router applies its own role guards.
 */
export const adminRouter = Router();

adminRouter.use(attachUser);
adminRouter.use('/auth', adminAuthRouter);
adminRouter.use(requireAuth);
adminRouter.use('/', adminDashboardRouter);
adminRouter.use('/orders', adminOrdersRouter);
adminRouter.use('/', adminCrmRouter);
adminRouter.use('/payments', adminPaymentsRouter);
adminRouter.use('/services', adminServicesRouter);
adminRouter.use('/settings', adminSettingsRouter);
adminRouter.use('/sheets', adminSheetsRouter);