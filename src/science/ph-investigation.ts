// Model standards for a practice exercise, not reference pH values for household products.
export const phSwatches = [
  { value: 2, color: '#ed8b27', name: 'Cam đậm' },
  { value: 4, color: '#d9c341', name: 'Vàng mù tạt' },
  { value: 6, color: '#93b448', name: 'Xanh lá nhạt' },
  { value: 7, color: '#419461', name: 'Xanh lá' },
  { value: 8, color: '#2e9b87', name: 'Xanh lục lam' },
  { value: 10, color: '#4082c9', name: 'Xanh dương' },
  { value: 12, color: '#7857b6', name: 'Tím xanh' },
] as const;
export const phSamples = [
  { id: 'lemon', label: 'Nước chanh', ph: 2, liquid: '#e0d5a5' },
  { id: 'water', label: 'Nước tinh khiết', ph: 7, liquid: '#c8dfdb' },
  { id: 'bicarbonate', label: 'Dung dịch baking soda', ph: 8, liquid: '#cbded9' },
  { id: 'soap', label: 'Nước xà phòng loãng', ph: 10, liquid: '#cad7e4' },
] as const;
export type PhSample = (typeof phSamples)[number];
export const phClasses = ['Acid', 'Trung tính', 'Base'] as const;
export const phClass = (value: number) => value < 7 ? 'Acid' : value > 7 ? 'Base' : 'Trung tính';
