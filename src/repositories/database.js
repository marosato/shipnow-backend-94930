import mongoose from 'mongoose';
import { User } from '../models/user.model.js';
import { Product } from '../models/product.model.js';

import { Order } from '../models/order.model.js';
import { Delivery } from '../models/delivery.model.js';

export async function connect(uri) {
  await mongoose.connect(uri, { serverSelectionTimeoutMS: 5000 });
  // El índice único de email debe existir antes de aceptar solicitudes.
  await Promise.all([User.init(), Product.init(), Order.init(), Delivery.init()]);
}

export function disconnect() {
  return mongoose.disconnect();
}
