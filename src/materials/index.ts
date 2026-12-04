import entries from './lessons.json';

export type LessonMaterials = Omit<(typeof entries)[number], 'studentWorksheet'> & { studentWorksheet?: string };
export const materialEntries: LessonMaterials[] = entries;
export const materialUrl = (path: string) =>
  import.meta.env.BASE_URL.replace(/\/?$/, '/') + path;
export const materialsUrl = materialUrl('tai-lieu/');

export function findMaterials(series: string, grade: number, book: string, slug: string) {
  return materialEntries.find((item) =>
    item.series === series && item.grade === grade && item.book === book && item.slug === slug
  );
}
