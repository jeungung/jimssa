import type { Status } from '../types.ts'
import { STATUS, STATUS_ORDER } from '../lib/constants.ts'

/** 누르면 휴대폰 기본 선택창이 뜨는 상태 칩 */
export function StatusChip({ value, onChange }: { value: Status; onChange: (s: Status) => void }) {
  return (
    <label className="status" style={{ color: STATUS[value].color, position: 'relative' }} onClick={(e) => e.stopPropagation()}>
      {STATUS[value].label}
      <select
        aria-label="상태"
        value={value}
        onChange={(e) => onChange(e.target.value as Status)}
        style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', cursor: 'pointer' }}
      >
        {STATUS_ORDER.map((s) => (
          <option key={s} value={s}>
            {STATUS[s].label}
          </option>
        ))}
      </select>
    </label>
  )
}
