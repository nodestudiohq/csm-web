// Safe to import in client components (no server code here).
const MESSAGES: Record<string, string> = {
    invalid_credentials: 'Invalid email or password.',
    CredentialsSignin: 'Invalid email or password.',
    account_locked: 'Too many failed attempts. Please wait 15 minutes and try again.',
    account_blocked: 'This account has been disabled. Please contact an administrator.',
    too_many_attempts: 'Too many login attempts from your network. Please try again later.',
    server_error: 'Something went wrong on our side. Please try again.',
    SessionRequired: 'Please sign in to continue.',
    default: 'Unable to sign in. Please try again.',
};

export function getAuthErrorMessage(code?: string | null) {
    return (code && MESSAGES[code]) || MESSAGES.default;
}
