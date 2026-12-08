// Colour theory: progress through the visit moves along green hues (calm = healthy / on track),
// cancelled is the complementary red. Translucent tints sit well on the glass cards.
export const STATUS_COLORS = {
  booked: { background: 'rgba(110, 231, 183, 0.14)', color: '#a7f3d0', border: '1px solid rgba(110, 231, 183, 0.35)' },
  'checked-in': { background: 'rgba(163, 230, 53, 0.14)', color: '#d9f99d', border: '1px solid rgba(163, 230, 53, 0.35)' },
  'in-consultation': { background: 'rgba(45, 212, 191, 0.16)', color: '#99f6e4', border: '1px solid rgba(45, 212, 191, 0.4)' },
  completed: { background: 'rgba(52, 211, 153, 0.24)', color: '#6ee7b7', border: '1px solid rgba(52, 211, 153, 0.55)' },
  cancelled: { background: 'rgba(248, 113, 113, 0.16)', color: '#fca5a5', border: '1px solid rgba(248, 113, 113, 0.45)' },
};
