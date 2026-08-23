
import bcrypt from 'bcrypt';
import { v4 as uuid } from 'uuid';
import { prisma } from '../../config/database';
import { config } from '../../config';
import {
  signAccessToken,
  signRefreshToken,
  verifyRefreshToken,
  hashToken,
  parseDuration,
} from '../../utils/jwt';
import {
  BadRequestError,
  UnauthorizedError,
  ConflictError,
} from '../../utils/errors';
import type { RegisterInput, LoginInput } from './auth.schema';

export async function register(input: RegisterInput) {
  const { email, password, name, organizationName } = input;
  const existing = await prisma.user.findUnique({ where: { email } });
  if (existing) {
    throw new ConflictError('Email already registered', 'EMAIL_EXISTS');
  }
  const passwordHash = await bcrypt.hash(password, config.BCRYPT_SALT_ROUNDS);
  const slug = organizationName
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
  const result = await prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: {
        email,
        passwordHash,
        name,
      },
    });

    const organization = await tx.organization.create({
      data: {
        name: organizationName,
        slug: `${slug}-${user.id.slice(0, 8)}`, // Unique slug
      },
    });

    await tx.orgMember.create({
      data: {
        userId: user.id,
        orgId: organization.id,
        role: 'org_admin', // Creator becomes admin
      },
    });

    return { user, organization };
  });
  const tokens = await generateTokenPair(
    result.user.id,
    result.organization.id,
    'org_admin'
  );

  return {
    user: {
      id: result.user.id,
      email: result.user.email,
      name: result.user.name,
    },
    organization: {
      id: result.organization.id,
      name: result.organization.name,
    },
    ...tokens,
  };
}

export async function login(input: LoginInput) {
  const { email, password } = input;
  const user = await prisma.user.findUnique({
    where: { email },
    include: {
      memberships: {
        include: { organization: true },
        take: 1, // Primary org (first membership)
      },
    },
  });

  if (!user) {
    throw new UnauthorizedError('Invalid email or password');
  }
  const valid = await bcrypt.compare(password, user.passwordHash);
  if (!valid) {
    throw new UnauthorizedError('Invalid email or password');
  }

  const membership = user.memberships[0];
  if (!membership) {
    throw new BadRequestError('User is not a member of any organization', 'NO_ORGANIZATION');
  }
  const tokens = await generateTokenPair(
    user.id,
    membership.orgId,
    membership.role
  );

  return {
    user: {
      id: user.id,
      email: user.email,
      name: user.name,
    },
    organization: {
      id: membership.organization.id,
      name: membership.organization.name,
    },
    ...tokens,
  };
}

export async function refresh(refreshTokenValue: string) {
  let payload;
  try {
    payload = verifyRefreshToken(refreshTokenValue);
  } catch {
    throw new UnauthorizedError('Invalid or expired refresh token');
  }
  const tokenHash = hashToken(refreshTokenValue);
  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
    include: {
      user: {
        include: {
          memberships: { take: 1 },
        },
      },
    },
  });

  if (!storedToken || storedToken.revokedAt) {
    throw new UnauthorizedError('Refresh token has been revoked');
  }

  if (storedToken.expiresAt < new Date()) {
    throw new UnauthorizedError('Refresh token has expired');
  }

  const membership = storedToken.user.memberships[0];
  if (!membership) {
    throw new BadRequestError('User is not a member of any organization', 'NO_ORGANIZATION');
  }
  await prisma.refreshToken.update({
    where: { id: storedToken.id },
    data: { revokedAt: new Date() },
  });

  const tokens = await generateTokenPair(
    storedToken.userId,
    membership.orgId,
    membership.role
  );

  return {
    ...tokens,
    user: {
      id: storedToken.user.id,
      email: storedToken.user.email,
      name: storedToken.user.name,
    },
  };
}

export async function logout(refreshTokenValue: string) {
  const tokenHash = hashToken(refreshTokenValue);

  const storedToken = await prisma.refreshToken.findUnique({
    where: { tokenHash },
  });

  if (storedToken && !storedToken.revokedAt) {
    await prisma.refreshToken.update({
      where: { id: storedToken.id },
      data: { revokedAt: new Date() },
    });
  }
}

export async function logoutAll(userId: string) {
  await prisma.refreshToken.updateMany({
    where: {
      userId,
      revokedAt: null,
    },
    data: {
      revokedAt: new Date(),
    },
  });
}

async function generateTokenPair(userId: string, orgId: string, role: string) {
  const tokenId = uuid();

  const accessToken = signAccessToken({ userId, orgId, role });
  const refreshToken = signRefreshToken({ userId, tokenId });
  const tokenHash = hashToken(refreshToken);
  const expiresAt = new Date(Date.now() + parseDuration(config.JWT_REFRESH_EXPIRES_IN));

  await prisma.refreshToken.create({
    data: {
      id: tokenId,
      tokenHash,
      userId,
      expiresAt,
    },
  });

  return { accessToken, refreshToken };
}
