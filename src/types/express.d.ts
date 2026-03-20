import 'express';

declare global {
  namespace Express {
    interface UserContext {
      id: string;
      mobileNumber: string;
      status: string;
    }

    interface Request {
      user?: UserContext;
    }
  }
}

export {};
