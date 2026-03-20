import { Request, Response } from 'express';
import { validatePhoneNumber } from '../services/phoneService';

export const submitPhoneNumber = (req: Request, res: Response) => {
  const { phone } = req.body;
  if (!validatePhoneNumber(phone)) {
    return res.status(400).json({ error: 'Invalid phone number format.' });
  }
  // Here we need third party which we can use to send the otp to the user. For now we will just return success.
  return res.status(200).json({ message: 'Phone number accepted.' });
};
