import { OrgRole } from '@prisma/client';
declare global {
  namespace Express {
    interface Request {
      user?: {
        userId: string;
        orgId: string;
        role: OrgRole;
      };
    }
  }
}
