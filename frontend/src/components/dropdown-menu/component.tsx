import { TankType } from '../../types';

interface DropdownMenuProps {
  data: TankType[];
  value: string | number;
  onChange: (value: string | number) => void;
  disabled?: boolean;
  id?: string;
}

export function DropdownMenu({
  data,
  id,
  value,
  onChange,
  disabled,
}: DropdownMenuProps) {
  return (
    <select
      id={id}
      onChange={(e) => onChange(e.target.value)}
      disabled={disabled}
      value={value}
    >
      {data.map((tankType, i) => {
        return (
          <option key={i} value={tankType.volume}>
            {tankType.name}
          </option>
        );
      })}
    </select>
  );
}
