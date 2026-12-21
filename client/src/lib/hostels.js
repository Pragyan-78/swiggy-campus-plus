export const CAMPUS_INFO = {
  name: 'NIT Silchar',
  subtitle: 'Fakiratilla, Silchar — Assam',
  short: 'NIT Silchar Campus',
};

export const NIT_SILCHAR_HOSTELS = [
  {
    group: "Boys' Hostels",
    options: [
      { value: 'BH-1 (Genesis)', label: 'BH-1 — Genesis', dropPoint: 'BH-1 Main Gate' },
      { value: 'BH-2 (2nd Harmonic)', label: 'BH-2 — 2nd Harmonic', dropPoint: 'BH-2 Gate Desk' },
      { value: 'BH-3 (Ecstasy)', label: 'BH-3 — Ecstasy', dropPoint: 'BH-3 Security Desk' },
      { value: 'BH-4 (4th Frolic)', label: 'BH-4 — 4th Frolic', dropPoint: 'BH-4 Main Entrance' },
      { value: 'BH-5 (Penta Zeppelin)', label: 'BH-5 — Penta Zeppelin', dropPoint: 'BH-5 Courtyard Gate' },
      { value: 'BH-6 (Rollicksome)', label: 'BH-6 — Rollicksome', dropPoint: 'BH-6 Gate Desk' },
      { value: 'BH-7', label: 'BH-7 — Boys Hostel 7', dropPoint: 'BH-7 Main Gate' },
      { value: 'BH-8', label: 'BH-8 — Boys Hostel 8', dropPoint: 'BH-8 Main Gate' },
      { value: 'BH-9 (Mega Hostel)', label: 'BH-9 — Mega Hostel', dropPoint: 'BH-9 Ground Floor Desk' },
    ],
  },
  {
    group: 'PG / Research Hostel',
    options: [
      { value: 'Aryabhatta Hostel (PG)', label: 'Aryabhatta Hostel (PG Boys)', dropPoint: 'Aryabhatta Main Desk' },
    ],
  },
  {
    group: "Girls' Hostels",
    options: [
      { value: 'GH-1', label: 'GH-1 — Girls Hostel 1', dropPoint: 'GH-1 Security Gate' },
      { value: 'GH-2', label: 'GH-2 — Girls Hostel 2', dropPoint: 'GH-2 Main Gate' },
      { value: 'GH-3 (Kalpana Chawla Hall)', label: 'GH-3 — Kalpana Chawla Hall', dropPoint: 'GH-3 Reception Gate' },
      { value: 'GH-4', label: 'GH-4 — Girls Hostel 4', dropPoint: 'GH-4 Security Desk' },
    ],
  },
];

export const ALL_HOSTEL_OPTIONS = NIT_SILCHAR_HOSTELS.flatMap((g) => g.options);
export const DEFAULT_HOSTEL = 'BH-9 (Mega Hostel)';

export function getDropPointForHostel(hostelValue) {
  const match = ALL_HOSTEL_OPTIONS.find((h) => h.value === hostelValue);
  return match ? match.dropPoint : `${hostelValue || DEFAULT_HOSTEL} Gate`;
}
