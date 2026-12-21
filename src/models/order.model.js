import { Schema, model } from 'mongoose';
import { ORDER_STATUS, ORDER_PRIORITY } from '../constants/index.js';

const orderSchema = new Schema({
  mockBatch: { type: String, select: false },
  userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  address: { type: String, required: true },
  status: { type: String, required: true, enum: Object.values(ORDER_STATUS) },
  priority: { type: String, required: true, enum: Object.values(ORDER_PRIORITY) }
}, { versionKey: false });

export const Order = model('Order', orderSchema);
