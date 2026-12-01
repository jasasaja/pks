import type { NextAuthOptions } from 'next-auth';
import CredentialsProvider from 'next-auth/providers/credentials';
import bcrypt from 'bcryptjs';
import { loginSchema } from '@/src/validations/cms/login';
import { getDb } from '@/src/lib/db';
import { consumeRateLimit } from '@/src/lib/rate-limit';

export const DUMMY_PASSWORD_HASH = '$2a$12$b/iTyo5zNb/PcAzy32o.O.3WAP6zjPBjGpvDRaSc5KWkAK5CI52na';

export const authOptions: NextAuthOptions = {
  providers: [
    CredentialsProvider({
      name: 'Credentials',
      credentials: {
        email: { label: 'Email', type: 'email', placeholder: 'admin@pkspamekasan.id' },
        password: { label: 'Password', type: 'password' },
      },
      async authorize(credentials, req) {
        const parsed = loginSchema.safeParse(credentials);
        if (!parsed.success) {
          throw new Error('Email dan password wajib diisi.');
        }
        const { email, password } = parsed.data;

        const rawForwardedFor = req.headers?.['x-forwarded-for'];
        const forwardedFor = Array.isArray(rawForwardedFor)
          ? rawForwardedFor[0]
          : typeof rawForwardedFor === 'string'
            ? rawForwardedFor.split(',')[0]
            : '';
        const ipAddress = forwardedFor?.trim() || 'unknown';

        const isEmailAllowed = await consumeRateLimit('login:email', email.trim().toLowerCase(), 5, '15 m');
        const isIpAllowed = await consumeRateLimit('login:ip', ipAddress, 15, '15 m');

        if (!isEmailAllowed || !isIpAllowed) {
          throw new Error('Terlalu banyak percobaan. Coba lagi dalam 15 menit.');
        }

        const sql = getDb();

        const [user] = await sql`
          SELECT id, nama, email, password_hash, role, is_active
          FROM admin_users
          WHERE email = ${email}
          LIMIT 1
        ` as { id: number; nama: string; email: string; password_hash: string; role: string; is_active: boolean }[];

        if (!user) {
          await bcrypt.compare(password, DUMMY_PASSWORD_HASH);
          throw new Error('Email atau password salah.');
        }

        const isPasswordValid = await bcrypt.compare(password, user.password_hash);

        if (!isPasswordValid) {
          throw new Error('Email atau password salah.');
        }

        if (!user.is_active) {
          throw new Error('Akun Anda telah dinonaktifkan. Hubungi Super Admin.');
        }

        await getDb()`
          UPDATE admin_users SET last_login = CURRENT_TIMESTAMP WHERE id = ${user.id}
        `;

        return {
          id: String(user.id),
          name: user.nama,
          email: user.email,
          role: user.role as 'ADMIN' | 'SUPER_ADMIN',
        };
      },
    }),
  ],
  session: {
    strategy: 'jwt',
    maxAge: 8 * 60 * 60,
  },
  callbacks: {
    async jwt({ token, user }) {
      if (user) {
        token.id = user.id;
        token.role = (user as { role: 'ADMIN' | 'SUPER_ADMIN' }).role;
      }
      return token;
    },
    async session({ session, token }) {
      if (session.user) {
        (session.user as { id?: string }).id = token.id as string;
        (session.user as { role?: string }).role = token.role as string;
      }
      return session;
    },
  },
  pages: {
    signIn: '/admin/login',
    error: '/admin/login',
  },
  secret: process.env.NEXTAUTH_SECRET,
};
