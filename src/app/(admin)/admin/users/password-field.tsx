'use client';

import { useState } from 'react';
import { Check, Copy, Eye, EyeOff, RefreshCw } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { generatePassword } from '@/lib/users/schema';

type Props = {
    id: string;
    value: string;
    onChange: (value: string) => void;
    error?: string;
    disabled?: boolean;
    label?: string;
};

export function PasswordField({ id, value, onChange, error, disabled, label = 'Password' }: Props) {
    const [show, setShow] = useState(false);
    const [copied, setCopied] = useState(false);

    async function copy() {
        if (!value) return;
        try {
            await navigator.clipboard.writeText(value);
            setCopied(true);
            setTimeout(() => setCopied(false), 2000);
        } catch {}
    }

    return (
        <div className="space-y-2">
            <Label htmlFor={id}>{label}</Label>
            <div className="flex gap-2">
                <Input
                    id={id}
                    type={show ? 'text' : 'password'}
                    autoComplete="new-password"
                    value={value}
                    disabled={disabled}
                    aria-invalid={!!error}
                    onChange={(e) => onChange(e.target.value)}
                />
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label={show ? 'Hide password' : 'Show password'}
                    onClick={() => setShow((v) => !v)}
                    disabled={disabled}
                >
                    {show ? <EyeOff /> : <Eye />}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    size="icon"
                    aria-label="Copy password"
                    onClick={copy}
                    disabled={disabled || !value}
                >
                    {copied ? <Check /> : <Copy />}
                </Button>
                <Button
                    type="button"
                    variant="outline"
                    disabled={disabled}
                    onClick={() => {
                        onChange(generatePassword());
                        setShow(true); // so you can see and copy what was generated
                    }}
                >
                    <RefreshCw /> Generate
                </Button>
            </div>
            {error ? (
                <p className="text-xs text-destructive">{error}</p>
            ) : (
                <p className="text-xs text-muted-foreground">8 to 72 characters. Share it with the user securely.</p>
            )}
        </div>
    );
}
