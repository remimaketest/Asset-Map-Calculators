'use client'

import { forwardRef, useCallback } from 'react'

interface CurrencyInputProps {
  label?: string
  value: number
  onChange: (value: number) => void
  prefix?: string
  suffix?: string
  className?: string
  disabled?: boolean
  placeholder?: string
  min?: number
  max?: number
}

const CurrencyInput = forwardRef<HTMLInputElement, CurrencyInputProps>(
  ({ label, value, onChange, prefix = 'R', suffix, className = '', disabled, placeholder = '0', min, max }, ref) => {
    const displayValue = value === 0 ? '' : value.toLocaleString('en-ZA', { maximumFractionDigits: 0 })

    const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
      const raw = e.target.value.replace(/[^0-9.]/g, '')
      const num = parseFloat(raw) || 0
      if (min !== undefined && num < min) return
      if (max !== undefined && num > max) return
      onChange(num)
    }, [onChange, min, max])

    const id = label?.toLowerCase().replace(/\s+/g, '-')

    return (
      <div className="flex flex-col gap-2">
        {label && (
          <label
            htmlFor={id}
            className="text-xs font-medium text-[var(--text-2)] uppercase tracking-wider"
          >
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {prefix && (
            <span className="absolute left-4 text-xs text-[var(--text-3)] pointer-events-none font-mono">
              {prefix}
            </span>
          )}
          <input
            ref={ref}
            id={id}
            type="text"
            inputMode="numeric"
            value={displayValue}
            onChange={handleChange}
            disabled={disabled}
            placeholder={placeholder}
            className={[
              'w-full bg-[var(--surface)] border border-[var(--border)] rounded',
              'text-sm text-[var(--text)] placeholder:text-[var(--text-3)]',
              'font-mono text-right',
              'transition-colors duration-100',
              'focus:outline-none focus:border-[var(--brand)] focus:ring-1 focus:ring-[var(--brand)]/20',
              disabled ? 'bg-[var(--surface-2)] text-[var(--text-3)]' : '',
              prefix ? 'pl-8' : 'pl-4',
              suffix ? 'pr-10' : 'pr-4',
              'py-2.5',
              className,
            ].join(' ')}
          />
          {suffix && (
            <span className="absolute right-4 text-xs text-[var(--text-3)] pointer-events-none">
              {suffix}
            </span>
          )}
        </div>
      </div>
    )
  }
)

CurrencyInput.displayName = 'CurrencyInput'
export default CurrencyInput
