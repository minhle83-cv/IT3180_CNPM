import FormField, { inputClass } from '../../components/form/FormField'
import { formatMoney } from '../../utils/format'

type Props = { id: string; label: string; value: string; error?: string; onChange: (digits: string) => void }

/** Ô nhập tiền: chỉ nhận chữ số, hiện số đã định dạng ở dưới để dễ đọc. */
export default function MoneyField({ id, label, value, error, onChange }: Props) {
  return (
    <FormField label={label} htmlFor={id} error={error} hint={value ? formatMoney(Number(value)) : undefined}>
      <input
        id={id}
        type="text"
        inputMode="numeric"
        autoComplete="off"
        maxLength={15}
        placeholder="Ví dụ: 5000000"
        value={value}
        aria-invalid={Boolean(error)}
        onChange={(event) => onChange(event.target.value.replace(/\D/g, ''))}
        className={inputClass}
      />
    </FormField>
  )
}
