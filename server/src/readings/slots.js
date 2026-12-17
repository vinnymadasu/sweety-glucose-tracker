/** The four daily time slots, in the order they happen. */
export const SLOTS = [
  { key: 'morning_fasting', label: 'Morning (fasting)' },
  { key: 'after_breakfast', label: 'After breakfast' },
  { key: 'after_lunch', label: 'After lunch' },
  { key: 'after_dinner', label: 'After dinner' },
];

export const SLOT_KEYS = SLOTS.map((slot) => slot.key);

export const MAX_READINGS_PER_DAY = 4;

export function slotLabel(key) {
  return SLOTS.find((slot) => slot.key === key)?.label ?? key;
}

/** SQL expression that sorts readings by slot in time order (morning first). */
export const SLOT_ORDER_SQL = `array_position(ARRAY['morning_fasting','after_breakfast','after_lunch','after_dinner'], slot)`;
