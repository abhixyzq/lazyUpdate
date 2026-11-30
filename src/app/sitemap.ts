import type { MetadataRoute } from 'next';
import { puCompleteSyllabusData } from '@/data/puSyllabusComplete';

export const dynamic = 'force-static';

const BASE_URL = 'https://www.lazyupdate.tech';

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date().toISOString();

  const staticRoutes: MetadataRoute.Sitemap = [
    { url: `${BASE_URL}/`, lastModified: now, changeFrequency: 'daily', priority: 1.0 },
    { url: `${BASE_URL}/syllabus/`, lastModified: now, changeFrequency: 'weekly', priority: 0.95 },
    { url: `${BASE_URL}/notices/`, lastModified: now, changeFrequency: 'daily', priority: 0.95 },
    { url: `${BASE_URL}/pyqs/`, lastModified: now, changeFrequency: 'weekly', priority: 0.9 },
    { url: `${BASE_URL}/results/`, lastModified: now, changeFrequency: 'daily', priority: 0.9 },
    { url: `${BASE_URL}/sgpa/`, lastModified: now, changeFrequency: 'monthly', priority: 0.85 },
    { url: `${BASE_URL}/attendance/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/calendar/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/timetable/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/tools/`, lastModified: now, changeFrequency: 'monthly', priority: 0.8 },
    { url: `${BASE_URL}/scholarships/`, lastModified: now, changeFrequency: 'monthly', priority: 0.75 },
    { url: `${BASE_URL}/internships/`, lastModified: now, changeFrequency: 'weekly', priority: 0.75 },
    { url: `${BASE_URL}/antiragging/`, lastModified: now, changeFrequency: 'yearly', priority: 0.6 },
    { url: `${BASE_URL}/contributors/`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/feedback/`, lastModified: now, changeFrequency: 'monthly', priority: 0.5 },
    { url: `${BASE_URL}/privacy/`, lastModified: now, changeFrequency: 'yearly', priority: 0.4 },
  ];

  const courseRoutes: MetadataRoute.Sitemap = puCompleteSyllabusData.map((course) => ({
    url: `${BASE_URL}/syllabus/${course.id}/`,
    lastModified: now,
    changeFrequency: 'monthly',
    priority: 0.85,
  }));

  const semesterRoutes: MetadataRoute.Sitemap = [];
  puCompleteSyllabusData.forEach((course) => {
    course.semesters.forEach((sem) => {
      semesterRoutes.push({
        url: `${BASE_URL}/syllabus/${course.id}/sem-${sem.semester}/`,
        lastModified: now,
        changeFrequency: 'monthly',
        priority: 0.8,
      });
    });
  });

  return [...staticRoutes, ...courseRoutes, ...semesterRoutes];
}
