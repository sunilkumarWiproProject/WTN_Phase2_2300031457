import React from "react";

// Reusable building blocks. They accept either `value`+`onChange` (controlled)
// or `defaultValue`+`inputRef` (uncontrolled) via ...inputProps.

export function TextField({ label, name, error, inputRef, ...inputProps }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <input id={name} name={name} ref={inputRef} aria-invalid={!!error} {...inputProps} />
      {error && <span className="error">{error}</span>}
    </div>
  );
}

export function SelectField({ label, name, options, error, inputRef, ...selectProps }) {
  return (
    <div className="field">
      <label htmlFor={name}>{label}</label>
      <select id={name} name={name} ref={inputRef} aria-invalid={!!error} {...selectProps}>
        <option value="">-- Select --</option>
        {options.map((o) => (
          <option key={o} value={o}>
            {o}
          </option>
        ))}
      </select>
      {error && <span className="error">{error}</span>}
    </div>
  );
}

export function RadioGroup({ label, name, options, error, ...radioProps }) {
  // radioProps: value + onChange (controlled) or defaultValue (uncontrolled)
  const { value, defaultValue, onChange } = radioProps;
  return (
    <div className="field">
      <span className="label">{label}</span>
      <div className="radios">
        {options.map((o) => (
          <label key={o} className="radio">
            <input
              type="radio"
              name={name}
              value={o}
              {...(value !== undefined
                ? { checked: value === o, onChange }
                : { defaultChecked: defaultValue === o })}
            />
            {o}
          </label>
        ))}
      </div>
      {error && <span className="error">{error}</span>}
    </div>
  );
}
