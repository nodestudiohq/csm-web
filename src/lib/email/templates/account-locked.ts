type AccountLockedTemplateProps = {
    name?: string;
    unlockUrl: string;
};

export function accountLockedTemplate({ name, unlockUrl }: AccountLockedTemplateProps) {
    return {
        subject: 'Your Account Has Been Temporarily Locked',

        text: `
Hello ${name || 'there'},

Your account has been temporarily locked as a security precaution due to unusual activity or multiple unsuccessful login attempts.

To regain access to your account, please use the following link:

${unlockUrl}

This link is valid for a limited time and can only be used once.

If you did not attempt to access your account, we recommend changing your password after regaining access.

If you did not initiate this request, you can safely ignore this email.
        `,

        html: `
        <div style="font-family: Arial, sans-serif; max-width: 600px; margin: 0 auto; color: #333; line-height: 1.6;">
            <h2>Your Account Has Been Temporarily Locked</h2>

            <p>Hello ${name || 'there'},</p>

            <p>
                Your account has been temporarily locked as a security precaution
                due to unusual activity or multiple unsuccessful login attempts.
            </p>

            <p>To regain access to your account, click below:</p>

            <div style="margin: 30px 0;">
                <a href="${unlockUrl}"
                    style="display:inline-block;background:#2563eb;color:#fff;text-decoration:none;padding:12px 24px;border-radius:6px;font-weight:bold;">
                    Regain Account Access
                </a>
            </div>

            <p>
                This link is valid for a limited time and can only be used once.
            </p>

            <p>
                If you did not attempt to access your account, we recommend
                changing your password after regaining access.
            </p>

            <p style="font-size:13px;color:#666;">
                If the button doesn't work, copy this URL into your browser:
                <br />
                <a href="${unlockUrl}">${unlockUrl}</a>
            </p>

            <hr style="border:none;border-top:1px solid #eee;margin:30px 0;" />

            <p style="font-size:12px;color:#888;">
                If you did not initiate this request, you can safely ignore this email.
            </p>
        </div>
        `,
    };
}
