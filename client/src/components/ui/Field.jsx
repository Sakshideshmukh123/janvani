import { useId } from 'react';

const CONTROL =
  'rounded-lg border bg-surface px-3 text-[15px] text-ink placeholder:text-muted/70 transition-colors ' +
  'focus:outline-none focus:ring-2 focus:ring-brand-500/25 focus:border-brand-500 disabled:bg-canvas';

const controlClass = (error, extra = '') =>
  `${CONTROL} ${error ? 'border-p1 focus:border-p1 focus:ring-p1/20' : 'border-line-strong'} ${extra}`;

/** Label + control + hint/error wrapper. The render prop receives the generated id and aria props. */
export function Field({ label, hint, error, optional, optionalLabel = 'optional', children, className = '' }) {
  const id = useId();
  const describedBy = error ? `${id}-error` : hint ? `${id}-hint` : undefined;
  return (
    <div className={className}>
      {label && (
        <label htmlFor={id} className="mb-1.5 block text-sm font-medium text-ink">
          {label}
          {optional && <span className="ml-1.5 font-normal text-muted">({optionalLabel})</span>}
        </label>
      )}
      {children({ id, 'aria-describedby': describedBy, 'aria-invalid': Boolean(error) || undefined })}
      {error ? (
        <p id={`${id}-error`} className="mt-1.5 text-[13px] text-p1">
          {error}
        </p>
      ) : (
        hint && (
          <p id={`${id}-hint`} className="mt-1.5 text-[13px] text-muted">
            {hint}
          </p>
        )
      )}
    </div>
  );
}

export function TextInput({ label, hint, error, optional, optionalLabel, className, ...props }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} optionalLabel={optionalLabel} className={className}>
      {(aria) => <input className={controlClass(error, 'h-10 w-full')} {...aria} {...props} />}
    </Field>
  );
}

export function TextArea({ label, hint, error, optional, optionalLabel, className, ...props }) {
  return (
    <Field label={label} hint={hint} error={error} optional={optional} optionalLabel={optionalLabel} className={className}>
      {(aria) => <textarea className={controlClass(error, 'w-full py-2.5 leading-relaxed resize-y')} {...aria} {...props} />}
    </Field>
  );
}

export function Select({ label, hint, error, className, children, ...props }) {
  return (
    <Field label={label} hint={hint} error={error} className={className}>
      {(aria) => (
        <select className={controlClass(error, 'h-10 w-full pr-8')} {...aria} {...props}>
          {children}
        </select>
      )}
    </Field>
  );
}

/** Compact select for filter bars (no label block). */
export function FilterSelect({ label, children, ...props }) {
  return (
    <select aria-label={label} className={controlClass(false, 'h-9 pr-8 text-sm')} {...props}>
      {children}
    </select>
  );
}
