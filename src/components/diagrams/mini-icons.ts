// Simple line icons for the "at a glance" figures. Each is drawn on a 24 by 24 grid and styled by
// the .md-ic rules in diagrams-mini.css. A shape with class "f" is filled instead of stroked.
export const miniIcons = {
  battery:
    '<rect x="2.5" y="7" width="16" height="10" rx="1.6"/><path d="M21 10.5v3"/><path d="M6.5 10v4M10.5 10v4M14.5 10v4"/>',
  supercap: '<path d="M3 12h7M14 12h7M10 5v14M14 5v14"/>',
  chip: '<rect x="6" y="6" width="12" height="12" rx="2"/><path d="M9.5 3v3M14.5 3v3M9.5 18v3M14.5 18v3M3 9.5h3M3 14.5h3M18 9.5h3M18 14.5h3"/><path d="M9 14l2-4 2 3 2-3"/>',
  car: '<path d="M3 15.5V12l2-4.5h14l2 4.5v3.5z"/><path d="M3 12h18"/><circle cx="7.5" cy="17.5" r="1.8"/><circle cx="16.5" cy="17.5" r="1.8"/>',
  pylon:
    '<path d="M12 3L7 21M12 3l5 18M8.5 9h7M7.5 14.5h9M9 9l6.5 5.5M15 9l-6.5 5.5"/><path d="M9.5 6h5"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/>',
  thermometer:
    '<path d="M10 14.2V5a2 2 0 0 1 4 0v9.2a4 4 0 1 1-4 0z"/><path d="M12 9v7.5"/><circle class="f" cx="12" cy="17" r="1.4"/>',
  slab: '<path d="M3 10l9-4 9 4-9 4z"/><path d="M3 10v4l9 4 9-4v-4"/><path d="M12 14v4"/>',
  curve: '<path d="M4 4v16h16"/><path d="M6.5 7c4 0 5.5 1.5 7 6s3 5 4.5 5"/>',
  network:
    '<path d="M5 6l7 3M5 6l7 6M5 12l7-3M5 12l7 3M5 18l7-6M5 18l7-3M12 9l7 3M12 15l7-3"/><circle class="f" cx="5" cy="6" r="1.7"/><circle class="f" cx="5" cy="12" r="1.7"/><circle class="f" cx="5" cy="18" r="1.7"/><circle class="f" cx="12" cy="9" r="1.7"/><circle class="f" cx="12" cy="15" r="1.7"/><circle class="f" cx="19" cy="12" r="1.7"/>',
  board:
    '<rect x="3" y="6" width="18" height="12" rx="2"/><rect x="7.5" y="9.5" width="6" height="5" rx="0.8"/><path d="M16 9.5h2.5M16 12h2.5M16 14.5h2.5"/>',
  sensor:
    '<circle class="f" cx="7" cy="12" r="2"/><path d="M11 8.2a5.5 5.5 0 0 1 0 7.6M14.5 5a10 10 0 0 1 0 14"/>',
  crate: '<path d="M3 8l9-4.5L21 8v9l-9 4.5L3 17z"/><path d="M3 8l9 4.5L21 8M12 12.5v9"/>',
} as const;

export type MiniIconName = keyof typeof miniIcons;
