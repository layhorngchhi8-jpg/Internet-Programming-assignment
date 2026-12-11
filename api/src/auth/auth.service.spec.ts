import { Test } from '@nestjs/testing';
import { ConflictException, UnauthorizedException } from '@nestjs/common';
import argon2 from 'argon2';
import { aUser } from '../testing/fixtures.js';
import { JwtService } from '@nestjs/jwt';
import { PrismaService } from '../prisma/prisma.service.js';
import { AuthService } from './auth.service.js';
import { createPrismaMock, type PrismaMock } from '../testing/prisma-mock.js';

describe('AuthService', () => {
  let service: AuthService;
  let prisma: PrismaMock;
  // A fake JwtService: we test our code, not the jsonwebtoken library
  const jwt = { signAsync: vi.fn().mockResolvedValue('signed.token.here') };

  beforeEach(async () => {
    prisma = createPrismaMock();
    jwt.signAsync.mockClear();
    const moduleRef = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: PrismaService, useValue: prisma },
        { provide: JwtService, useValue: jwt },
      ],
    }).compile();
    service = moduleRef.get(AuthService);
  });

  it('can be created', () => {
    expect(service).toBeDefined();
  });

  let passwordHash: string;
  beforeAll(async () => {
    passwordHash = await argon2.hash('student-pass');
  });

  // A4. Tip: argon2.hash('student-pass') in a beforeAll gives a real hash to log in with.
  describe('register', () => {
    it('stores a lower-case email and an argon2 hash, never the password', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      prisma.user.create.mockResolvedValue(aUser());
      await service.register({
        email: 'Dara@Example.edu',
        name: 'Dara',
        password: 'student-pass',
      });
      const { data } = prisma.user.create.mock.calls[0]![0];
      expect(data.email).toBe('dara@example.edu');
      expect(data).not.toHaveProperty('password');
      expect(await argon2.verify(data.passwordHash, 'student-pass')).toBe(true);
    });
    it('409 if the email is taken, in any letter case', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());
      await expect(
        service.register({
          email: 'DARA@example.edu',
          name: 'Dara',
          password: 'student-pass',
        }),
      ).rejects.toThrow(ConflictException);
      expect(prisma.user.findUnique).toHaveBeenCalledWith({
        where: { email: 'dara@example.edu' },
      });
      expect(prisma.user.create).not.toHaveBeenCalled();
    });
  });

  describe('login', () => {
    it('signs a token with the user id as `sub`, and returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser({ passwordHash }));
      const result = await service.login({
        email: 'dara@example.edu',
        password: 'student-pass',
      });
      expect(jwt.signAsync).toHaveBeenCalledWith({
        sub: 3,
        email: 'dara@example.edu',
        role: 'STUDENT',
      });
      expect(result.accessToken).toBe('signed.token.here');
      expect(result.user).not.toHaveProperty('passwordHash');
    });

    it('the same 401 for a wrong password and for an unknown email', async () => {
      const message = 'Invalid email or password';
      prisma.user.findUnique.mockResolvedValue(aUser({ passwordHash }));
      await expect(
        service.login({ email: 'dara@example.edu', password: 'wrong' }),
      ).rejects.toThrow(message);
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(
        service.login({ email: 'nobody@example.edu', password: 'wrong' }),
      ).rejects.toThrow(message);
      expect(jwt.signAsync).not.toHaveBeenCalled();
    });
  });

  describe('me', () => {
    it('returns the user without the hash', async () => {
      prisma.user.findUnique.mockResolvedValue(aUser());
      const user = await service.me(3);
      expect(user.id).toBe(3);
      expect(user).not.toHaveProperty('passwordHash');
    });

    it('401 if the account was deleted after the token was issued', async () => {
      prisma.user.findUnique.mockResolvedValue(null);
      await expect(service.me(3)).rejects.toThrow(UnauthorizedException);
    });
  });
});
