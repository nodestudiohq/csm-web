import { CredentialsSignin } from 'next-auth';

// Each `code` reaches the browser via signIn(...).code.
export class InvalidCredentialsError extends CredentialsSignin {
    code = 'invalid_credentials';
}
export class AccountLockedError extends CredentialsSignin {
    code = 'account_locked';
}
export class TooManyAttemptsError extends CredentialsSignin {
    code = 'too_many_attempts';
}
export class ServerError extends CredentialsSignin {
    code = 'server_error';
}
