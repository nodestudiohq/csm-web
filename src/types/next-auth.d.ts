// types/next-auth.d.ts

import type { DefaultSession } from 'next-auth';

type Role = 'ADMIN' | 'EDITOR' | 'AUTHOR';

declare module 'next-auth' {
    interface User {
        role: Role;
    }

    interface Session {
        user: {
            id: string;
            role: Role;
        } & DefaultSession['user'];
    }
}

declare module 'next-auth/jwt' {
    interface JWT {
        id: string;
        role: Role;
    }
}
