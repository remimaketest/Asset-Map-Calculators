import { forwardRef } from 'react'

interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string
  error?: string
  prefix?: string
  suffix?: string
}

const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, prefix, suffix, className = '', id, ...props }, ref) => {
    const inputId = id || label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={inputId}
            className="text-xs font-medium text-[var(--text-2)] uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-4 text-sm text-[var(--text-3)] pointer-events-none font-mono">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={inputId}
            className={[
              'w-full bg-[var(--surface)] border border-[var(--border)] rounded',
              'text-sm text-[var(--text)] placeholder:text-[var(--text-3)]',
              'transition-colors duration-100',
              'focus:outline-none focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]/20',
              error ? 'border-[var(--accent)]' : '',
              prefix ? 'pl-8' : 'pl-4',
              suffix ? 'pr-11' : 'pr-4',
              'py-2.5',
              className,
            ].join(' ')}
            {...props}
          />
          {suffix && (
            <span className="absolute right-3 text-xs text-[var(--text-3)] pointer-events-none">
              {suffix}
            </span>
          )}
        </div>
        {error && <p className="text-xs text-[var(--accent)]">{error}</p>}
      </div>
    )
  }
)

Input.displayName = 'Input'
export default Input
