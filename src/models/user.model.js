import { Schema, model } from 'mongoose';
import { USER_ROLES } from '../constants/index.js';

const userSchema = new Schema({
  mockBatch: { type: String, select: false },
  name: { type: String, required: true, maxlength: 100 },
  email: { type: String, required: true, unique: true, maxlength: 254 },
  role: { type: String, required: true, enum: Object.values(USER_ROLES) }
}, { versionKey: false });

export const User = model('User', userSchema);
