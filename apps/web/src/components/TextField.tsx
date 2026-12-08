import { type InputHTMLAttributes, useId, useState } from 'react';
import { useT } from '../i18n/translate';

interface TextFieldProps extends InputHTMLAttributes<HTMLInputElement> {
  label: string;
  error?: string;
  hint?: string;
}

export function TextField({ label, error, hint, ...input }: TextFieldProps) {
  const id = useId();
  const { t } = useT();
  const [shown, setShown] = useState(false);
  const isPassword = input.type === 'password';
  const messageId = `${id}-message`;
  const message = error ?? hint;

  return (
    <div className="flex flex-col gap-1">
      <label htmlFor={id} className="text-sm font-medium text-gray-800">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          aria-invalid={Boolean(error)}
          aria-describedby={message ? messageId : undefined}
          className={`w-full rounded-xl border px-3 py-2  outline-none focus:ring-2 focus:ring-emerald-500 ${
            error ? 'border-red-500' : 'border-gray-300'
          }`}
          {...input}
          type={isPassword && shown ? 'text' : input.type}
        />
        {isPassword && (
          <button
            type="button"
            onClick={() => setShown((value) => !value)}
            className="absolute inset-y-0 right-0 min-w-14 px-3 text-sm font-medium text-emerald-700"
          >
            {t(shown ? 'auth.hidePassword' : 'auth.showPassword')}
          </button>
        )}
      </div>
      {message && (
        <p id={messageId} className={`text-sm ${error ? 'text-red-600' : 'text-gray-600'}`}>
          {message}
        </p>
      )}
    </div>
  );
}
