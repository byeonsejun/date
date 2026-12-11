import type { ReactNode } from 'react';

type BaseSelectProps = {
  id: string;
  label: string;
  selected: string;
  onChange: (value: string) => void;
  children: ReactNode;
};

export default function BaseSelect({ id, label, selected, onChange, children }: BaseSelectProps) {
  return (
    <div className="w-full">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <select
        id={id}
        value={selected}
        onChange={(event) => onChange(event.target.value)}
        className="w-full rounded-lg grow p-2 border-2 border-dashed border-[#ededed] outline-none"
        aria-label={label}
      >
        {children}
      </select>
    </div>
  );
}
