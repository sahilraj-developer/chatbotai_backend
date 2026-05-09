import { Request, Response } from 'express';
import jwt from 'jsonwebtoken';
import User from '../models/User';
import logger from '../config/logger';

const JWT_SECRET = process.env.JWT_SECRET || 'supersecretjwtkey';

export const requestOtp = async (req: Request, res: Response) => {
  const { phone } = req.body;

  if (!phone) {
    return res.status(400).json({ message: 'Phone number is required' });
  }

  try {
    // Generate a 6-digit OTP (for dev, we could hardcode or randomly generate)
    const otp = '000000'; // Hardcoded for easier testing with the frontend
    const otpExpiry = new Date(Date.now() + 10 * 60000); // 10 mins

    let user = await User.findOne({ phone });

    if (!user) {
      user = new User({ phone, otp, otpExpiry });
    } else {
      user.otp = otp;
      user.otpExpiry = otpExpiry;
    }

    await user.save();
    
    logger.info(`OTP ${otp} generated for phone ${phone}`);
    
    res.status(200).json({ message: 'OTP sent successfully' });
  } catch (error) {
    logger.error(`Error requesting OTP: ${error}`);
    res.status(500).json({ message: 'Server error' });
  }
};

export const verifyOtp = async (req: Request, res: Response) => {
  const { phone, otp } = req.body;

  if (!phone || !otp) {
    return res.status(400).json({ message: 'Phone and OTP are required' });
  }

  try {
    const user = await User.findOne({ phone });

    if (!user) {
      return res.status(404).json({ message: 'User not found' });
    }

    if (user.otp !== otp || (user.otpExpiry && user.otpExpiry < new Date())) {
      return res.status(400).json({ message: 'Invalid or expired OTP' });
    }

    user.isVerified = true;
    user.otp = ''; // clear otp
    await user.save();

    const token = jwt.sign({ id: user._id, phone: user.phone }, JWT_SECRET, { expiresIn: '30d' });

    logger.info(`User ${phone} successfully verified and logged in`);

    res.status(200).json({ token, user: { id: user._id, phone: user.phone } });
  } catch (error) {
    logger.error(`Error verifying OTP: ${error}`);
    res.status(500).json({ message: 'Server error' });
  }
};
