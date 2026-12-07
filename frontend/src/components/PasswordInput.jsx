import { useState } from 'react';

/**
 * Password input with a show/hide toggle so users can reveal what they type.
 * Passes through name/value/onChange/placeholder/autoComplete like a normal input.
 */
export default function PasswordInput({
  name,
  value,
  onChange,
  placeholder,
  autoComplete = 'current-password',
  required = false,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="password-wrap">
      <input
        type={visible ? 'text' : 'password'}
        name={name}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        autoComplete={autoComplete}
        required={required}
      />
      <button
        type="button"
        className="password-toggle"
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        tabIndex={-1}
      >
        {visible ? '🙈' : '👁️'}
      </button>
    </div>
  );
}
