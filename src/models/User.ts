import mongoose, { Document, Schema } from 'mongoose';

export interface IUser extends Document {
  phone: string;
  otp: string;
  otpExpiry: Date;
  isVerified: boolean;
  createdAt: Date;
}

const UserSchema: Schema = new Schema({
  phone: { type: String, required: true, unique: true },
  otp: { type: String },
  otpExpiry: { type: Date },
  isVerified: { type: Boolean, default: false },
  createdAt: { type: Date, default: Date.now },
});

export default mongoose.model<IUser>('User', UserSchema);
