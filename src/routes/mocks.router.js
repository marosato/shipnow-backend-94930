import { Router } from 'express';
import * as controller from '../controllers/mock.controller.js';

const router = Router();
router.get('/users', controller.previewUsers);
router.get('/dataset', controller.previewDataset);
router.post('/seed', controller.seedUsers);
router.post('/seed/dataset', controller.seedDataset);
export default router;
