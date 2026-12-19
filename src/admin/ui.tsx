export const inputClass =
  'w-full rounded-md border border-black/20 bg-white px-3 py-2 text-sm focus:border-[#687334] focus:outline-hidden'

export function Button({ variant = 'primary', className = '', ...props }: React.ButtonHTMLAttributes<HTMLButtonElement> & {
  variant?: 'primary' | 'secondary' | 'ghost' | 'danger'
}) {
  const styles = {
    primary: 'bg-[#ae3b22] text-white hover:bg-[#96341f]',
    secondary: 'border border-black/20 bg-white hover:bg-black/5',
    ghost: 'hover:bg-black/5',
    danger: 'border border-[#ae3b22]/40 bg-white text-[#ae3b22] hover:bg-[#ae3b22]/10',
  }[variant]
  return (
    <button
      type="button"
      className={`cursor-pointer rounded-md px-3 py-1.5 text-sm disabled:cursor-not-allowed disabled:opacity-60 ${styles} ${className}`}
      {...props}
    />
  )
}
