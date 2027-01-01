import React, { useState } from 'react';

export default function PasswordInput({
  id,
  value,
  onChange,
  placeholder = 'Enter password',
  required = false,
  minLength,
  autoComplete,
  className = '',
  icon = null,
}) {
  const [visible, setVisible] = useState(false);

  return (
    <div className="input-group">
      {icon && (
        <span className="input-group-text">
          <i className={`bi ${icon}`} />
        </span>
      )}
      <input
        id={id}
        type={visible ? 'text' : 'password'}
        className={`form-control ${visible ? 'pwd-revealed' : ''} ${className}`}
        value={value}
        onChange={onChange}
        placeholder={placeholder}
        required={required}
        minLength={minLength}
        autoComplete={autoComplete}
      />
      <button
        type="button"
        className={`btn password-toggle-btn ${visible ? 'is-visible' : ''}`}
        onClick={() => setVisible((v) => !v)}
        aria-label={visible ? 'Hide password' : 'Show password'}
        title={visible ? 'Hide password' : 'Show password'}
      >
        <i className={`bi ${visible ? 'bi-eye-slash' : 'bi-eye'} eye-animating`} />
      </button>
    </div>
  );
}
