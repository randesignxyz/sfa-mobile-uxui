'use client';

import type { InputHTMLAttributes } from 'react';
import { formatPhone } from '@/lib/format-phone';

type Props = Omit<
  InputHTMLAttributes<HTMLInputElement>,
  'value' | 'onChange' | 'type'
> & { value: string; onValueChange: (value: string) => void };

export function PhoneNumberInput({ value, onValueChange, ...props }: Props) {
  return (
    <input
      {...props}
      type="tel"
      inputMode="tel"
      autoComplete="tel"
      value={value}
      onChange={(event) => {
        const input = event.currentTarget;
        const position = input.selectionStart ?? input.value.length;
        let raw = input.value;
        let before = raw.slice(0, position);
        // Deleting a separator also deletes the adjacent digit, avoiding a stuck caret.
        if (
          (event.nativeEvent as InputEvent).inputType ===
            'deleteContentBackward' &&
          raw.replace(/\D/g, '') === value.replace(/\D/g, '') &&
          position > 0
        ) {
          raw = raw.slice(0, position - 1) + raw.slice(position);
          before = raw.slice(0, position - 1);
        }
        const formatted = formatPhone(raw);
        const symbolsBefore = before.replace(/[^+\d]/g, '').length;
        onValueChange(formatted);
        requestAnimationFrame(() => {
          if (document.activeElement !== input) return;
          let symbols = 0;
          let caret = 0;
          while (caret < formatted.length && symbols < symbolsBefore) {
            if (/[+\d]/.test(formatted[caret])) symbols++;
            caret++;
          }
          input.setSelectionRange(caret, caret);
        });
      }}
    />
  );
}
