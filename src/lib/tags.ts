import { type ClassValue } from "clsx"

export const PREDEFINED_TAGS = [
  { id: 'ВКС', label: 'ВКС' },
  { id: 'Напомнить', label: 'Напомнить' },
  { id: 'Сделать', label: 'Сделать' },
] as const;

export type PredefinedTagId = typeof PREDEFINED_TAGS[number]['id'];

export const TAG_COLORS: Record<PredefinedTagId, ClassValue> = {
  'ВКС': 'bg-blue-500 text-blue-50',
  'Напомнить': 'bg-yellow-400 text-yellow-900',
  'Сделать': 'bg-green-500 text-green-50',
};

export const TAG_DOT_COLORS: Record<PredefinedTagId, ClassValue> = {
    'ВКС': 'bg-blue-500',
    'Напомнить': 'bg-yellow-400',
    'Сделать': 'bg-green-500',
};