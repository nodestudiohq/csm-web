import NextAuth, { Session, User } from 'next-auth';
import Credentials from 'next-auth/providers/credentials';
import { authorizeCredentials } from '@/lib/auth/authorize';
import { JWT } from 'next-auth/jwt';

export const { handlers, auth, signIn, signOut } = NextAuth({
    trustHost: true,
    pages: { signIn: '/auth/login', error: '/auth/login' },
    session: {
        strategy: 'jwt', // required for the Credentials provider
        maxAge: 60 * 60 * 8, // 8 hours
        updateAge: 60 * 30,
    },
    providers: [
        Credentials({
            credentials: {
                email: { label: 'Email', type: 'email' },
                password: { label: 'Password', type: 'password' },
            },
            authorize: (credentials, request) => authorizeCredentials(credentials, request),
        }),
    ],
    callbacks: {
        authorized({ auth, request: { nextUrl } }) {
            const isLoggedIn = !!auth?.user;
            const isAdminArea = nextUrl.pathname.startsWith('/admin');

            if (nextUrl.pathname === '/auth/login' && isLoggedIn) {
                return Response.redirect(new URL('/admin', nextUrl));
            }
            if (isAdminArea) return isLoggedIn; // false → redirected to /login?callbackUrl=
            return true;
        },
        jwt({ token, user }: { token: JWT; user: User }) {
            if (user) {
                token.sub = user.id!;
                token.role = user.role;
            }
            return token;
        },
        session({ session, token }: { session: Session; token: JWT }) {
            session.user.id = token.sub!;
            session.user.role = token.role;
            return session;
        },
    },
});
