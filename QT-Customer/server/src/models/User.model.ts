import { Schema, model, Document } from 'mongoose';

export interface IUser extends Document {
  name: string;
  email?: string;             
  phone: string;              
  password?: string;
  address?: string;
  role: 'member' | 'admin' | 'staff';
  loyaltyPoints: number;
  createdAt: Date;
  updatedAt: Date;
}

const userSchema = new Schema<IUser>(
  {
    name: { type: String, required: true },
    email: { type: String, lowercase: true, sparse: true },
    phone: { type: String, required: true, unique: true, trim: true },
    password: { type: String, required: true },
    address: { type: String },
    role: { 
      type: String, 
      enum: ['member', 'admin', 'staff'], 
      default: 'member' 
    },
    loyaltyPoints: { type: Number, default: 0 },
  },
  { timestamps: true }
);

export const User = model<IUser>('User', userSchema);