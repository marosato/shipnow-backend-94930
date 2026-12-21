import { Schema, model } from 'mongoose';
import { DELIVERY_STATUS } from '../constants/index.js';

const deliverySchema = new Schema({
  mockBatch: { type: String, select: false },
  orderId: { type: Schema.Types.ObjectId, ref: 'Order', required: true, unique: true },
  driverId: { type: Schema.Types.ObjectId, ref: 'User', default: null },
  status: { type: String, required: true, enum: Object.values(DELIVERY_STATUS) }
}, { versionKey: false });

export const Delivery = model('Delivery', deliverySchema);
