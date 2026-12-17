'use client';

import { useState } from 'react';
import { CalendarIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Calendar } from '@/components/ui/calendar';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';

// "YYYY-MM-DD" <-> local Date (avoids the UTC off-by-one from new Date("YYYY-MM-DD"))
function fromYmd(v: string): Date | undefined {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v);
    return m ? new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3])) : undefined;
}

function toYmd(d: Date) {
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${d.getFullYear()}-${m}-${day}`;
}

export function DatePicker({
    id,
    name,
    value,
    onChange,
}: {
    id: string;
    name: string;
    value: string; // YYYY-MM-DD
    onChange: (v: string) => void;
}) {
    const [open, setOpen] = useState(false);
    const selected = fromYmd(value);

    return (
        <>
            {/* submits the value with the form */}
            <input type="hidden" name={name} value={value} />

            <Popover open={open} onOpenChange={setOpen}>
                <PopoverTrigger
                    render={
                        <Button
                            id={id}
                            type="button"
                            variant="outline"
                            className="w-full justify-start font-normal sm:w-56"
                        />
                    }
                >
                    <CalendarIcon className="text-muted-foreground size-4" />
                    {selected ? selected.toLocaleDateString('en-US', { dateStyle: 'medium' }) : 'Pick a date'}
                </PopoverTrigger>

                <PopoverContent className="w-auto p-0" align="start">
                    <Calendar
                        mode="single"
                        selected={selected}
                        defaultMonth={selected}
                        captionLayout="dropdown"
                        startMonth={new Date(2015, 0)}
                        endMonth={new Date(2035, 11)}
                        onSelect={(d) => {
                            if (!d) return;
                            onChange(toYmd(d));
                            setOpen(false);
                        }}
                    />
                </PopoverContent>
            </Popover>
        </>
    );
}
