import * as RadixSelect from '@radix-ui/react-select';
import type { SelectProps } from '../../contracts/ui.ts';
import { ChevronDownIcon } from '../icons/icons.tsx';
import styles from './Select.module.css';

export function Select<T extends string>({ label, value, options, onChange, disabled }: SelectProps<T>) {
  const handleValueChange = (next: string) => {
    const option = options.find((candidate) => candidate.value === next);
    if (option) onChange(option.value);
  };

  return (
    <RadixSelect.Root value={value} onValueChange={handleValueChange} disabled={disabled}>
      <RadixSelect.Trigger className={styles.trigger} aria-label={label}>
        <span className={styles.value}>
          <RadixSelect.Value />
        </span>
        <RadixSelect.Icon className={styles.icon}>
          <ChevronDownIcon strokeWidth={2.25} />
        </RadixSelect.Icon>
      </RadixSelect.Trigger>
      <RadixSelect.Portal>
        <RadixSelect.Content className={styles.content} position="popper" sideOffset={4}>
          <RadixSelect.Viewport>
            {options.map((option) => (
              <RadixSelect.Item key={option.value} value={option.value} className={styles.item}>
                <RadixSelect.ItemText>{option.label}</RadixSelect.ItemText>
              </RadixSelect.Item>
            ))}
          </RadixSelect.Viewport>
        </RadixSelect.Content>
      </RadixSelect.Portal>
    </RadixSelect.Root>
  );
}
