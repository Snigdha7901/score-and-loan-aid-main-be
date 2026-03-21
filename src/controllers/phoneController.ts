import { Request, Response } from 'express';
import {
  initializeUsersTable,
  normalizePhonePayload,
  upsertUserByPhone,
  validateDateOfBirth,
  validatePanNumber,
  validatePhoneNumber
} from '../services/phoneService';

export const submitPhoneNumber = async (req: Request, res: Response) => {
  try {
    const payload = normalizePhonePayload(req.body);

    if (!validatePhoneNumber(payload.phone)) {
      return res.status(400).json({ error: 'Invalid phone number format.' });
    }

    if (payload.name !== undefined && payload.name.length < 2) {
      return res.status(400).json({ error: 'Name must be at least 2 characters long.' });
    }

    if (payload.pan !== undefined && !validatePanNumber(payload.pan)) {
      return res.status(400).json({ error: 'Invalid PAN number format.' });
    }

    if (payload.dob !== undefined && !validateDateOfBirth(payload.dob)) {
      return res.status(400).json({ error: 'DOB must be in YYYY-MM-DD format.' });
    }

    await initializeUsersTable();
    const user = await upsertUserByPhone(payload);

    return res.status(200).json({
      message: 'Phone number accepted.',
      user: {
        id: user.id,
        phone: user.mobile_number,
        name: user.full_name,
        pan: user.pan,
        dob: user.date_of_birth,
        isActive: user.is_active
      }
    });
  } catch (err) {
    return res.status(503).json({
      error: 'Failed to save user details.',
      details: err instanceof Error ? err.message : err
    });
  }
};
