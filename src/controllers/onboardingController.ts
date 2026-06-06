import { Request, Response } from 'express';
import {
  normalizePhonePayload,
  OtpThrottleError,
  OtpVerificationError,
  requestPhoneOtp,
  upsertUserByPhone,
  validateDateOfBirth,
  validatePanNumber,
  validatePhoneNumber,
  PanVerificationError,
  verifyPan,
  verifyOtpSessionToken,
  verifyPhoneOtp
} from '../services/onboardingService';
import { findSubscriberByUserId } from '../services/paymentService';

export const verifyPanDetails = async (req: Request, res: Response) => {
  try {
    const pan = String(req.body.pan || '').trim().toUpperCase();

    if (!validatePanNumber(pan)) {
      return res.status(400).json({
        error: 'Invalid PAN number format.',
        isVerified: false
      });
    }

    const result = await verifyPan(pan);

    if (!result.isVerified) {
      return res.status(400).json({
        error: 'PAN invalid',
        ...result
      });
    }

    return res.status(200).json({
      message: 'PAN verified successfully.',
      ...result
    });
  } catch (err) {
    if (err instanceof PanVerificationError) {
      return res.status(err.statusCode).json({
        error: 'Failed to verify PAN.',
        details: err.message
      });
    }

    return res.status(500).json({
      error: 'Failed to verify PAN.',
      details: err instanceof Error ? err.message : err
    });
  }
};

export const submitUserDetails = async (req: Request, res: Response) => {
  try {
    const payload = normalizePhonePayload(req.body);

    if (!validatePhoneNumber(payload.phone)) {
      return res.status(400).json({ error: 'Invalid phone number format.' });
    }

    if (!payload.sessionToken) {
      return res.status(401).json({ error: 'OTP verification is required before saving details.' });
    }

    const isOtpSessionValid = await verifyOtpSessionToken(payload.phone, payload.sessionToken);
    if (!isOtpSessionValid) {
      return res.status(401).json({ error: 'Invalid or expired OTP session.' });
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

    if (!payload.name || !payload.pan || !payload.dob) {
      return res.status(400).json({ error: 'Full name, PAN and DOB are required.' });
    }

    const panVerification = await verifyPan(payload.pan);
    if (!panVerification.isVerified) {
      return res.status(400).json({
        error: 'PAN invalid',
        pan: panVerification.pan,
        isPanVerified: false,
        panStatus: panVerification.status,
        panStatusDescription: panVerification.statusDescription
      });
    }

    const user = await upsertUserByPhone(payload);
    const subscriber = await findSubscriberByUserId(user.id);
    const isSubscriber = Boolean(subscriber);

    return res.status(200).json({
      message: isSubscriber
        ? 'Subscriber found. Redirect to home.'
        : user.is_active
          ? 'User details saved.'
          : 'User details incomplete.',
      isSubscriber,
      requiresDetails: !user.is_active,
      redirectTo: isSubscriber && user.is_active ? 'home' : null,
      user: {
        id: user.id,
        phone: user.mobile_number,
        name: user.full_name,
        pan: user.pan,
        dob: user.date_of_birth,
        isActive: user.is_active
      },
      panVerification: {
        isVerified: panVerification.isVerified,
        status: panVerification.status,
        statusDescription: panVerification.statusDescription,
        registeredName: panVerification.registeredName
      }
    });
  } catch (err) {
    if (err instanceof PanVerificationError) {
      return res.status(err.statusCode).json({
        error: 'Failed to verify PAN.',
        details: err.message
      });
    }

    console.log(err);
    return res.status(503).json({
      error: 'Failed to save user details.',
      details: err instanceof Error ? err.message : err
    });
  }
};

export const requestOtp = async (req: Request, res: Response) => {
  try {
    const phone = String(req.body.phone || '').trim();
    console.log(`[request-otp] received phone=${phone}`);
    const result = await requestPhoneOtp(phone);

    return res.status(200).json({
      message: 'OTP sent successfully.',
      phone: result.phone,
      expiresAt: result.expiresAt,
      devOtp: result.devOtp
    });
  } catch (err) {
    if (err instanceof OtpThrottleError) {
      if (err.retryAfterSeconds) {
        res.setHeader('Retry-After', String(err.retryAfterSeconds));
      }

      return res.status(429).json({
        error: err.message,
        retryAfterSeconds: err.retryAfterSeconds
      });
    }

    return res.status(400).json({
      error: err instanceof Error ? err.message : err
    });
  }
};

export const verifyOtp = async (req: Request, res: Response) => {
  try {
    const phone = String(req.body.phone || '').trim();
    const otp = String(req.body.otp || '').trim();
    const result = await verifyPhoneOtp(phone, otp);
    const user = await upsertUserByPhone({ phone: result.phone });
    const subscriber = await findSubscriberByUserId(user.id);
    const isSubscriber = Boolean(subscriber);

    return res.status(200).json({
      message: 'OTP verified successfully.',
      phone: result.phone,
      sessionToken: result.sessionToken,
      failedAttempt: result.failedAttempt,
      isBlocked: result.isBlocked,
      isSubscriber,
      requiresDetails: !user.is_active,
      redirectTo: isSubscriber && user.is_active ? 'home' : null,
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
    if (err instanceof OtpVerificationError) {
      return res.status(err.isBlocked ? 403 : 400).json({
        error: err.message,
        failedAttempt: err.failedAttempt,
        isBlocked: err.isBlocked
      });
    }

    return res.status(400).json({
      error: err instanceof Error ? err.message : err,
      failedAttempt: 0,
      isBlocked: false
    });
  }
};
