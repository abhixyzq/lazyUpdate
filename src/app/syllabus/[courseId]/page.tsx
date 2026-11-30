import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { puCompleteSyllabusData } from '@/data/puSyllabusComplete';
import { CourseSemesterView } from '@/components/CourseSemesterView';

interface CoursePageProps {
  params: Promise<{
    courseId: string;
  }>;
}

export function generateStaticParams() {
  return puCompleteSyllabusData.map((course) => ({
    courseId: course.id,
  }));
}

export async function generateMetadata({ params }: CoursePageProps): Promise<Metadata> {
  const { courseId } = await params;
  const course = puCompleteSyllabusData.find((c) => c.id === courseId);

  if (!course) {
    return {
      title: 'Course Syllabus Not Found',
    };
  }

  const title = `Patna University ${course.name} Syllabus (Sem 1–${course.totalSemesters})`;
  const description = `Download & view complete Patna University ${course.name} (${course.shortCode}) ${course.degree} syllabus across all ${course.totalSemesters} semesters. Includes Major (MJC), Minor (MIC), MDC, SEC, units, and recommended books on Lazy PU.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/syllabus/${course.id}/`,
    },
    keywords: [
      `Patna University ${course.name} syllabus`,
      `PU ${course.shortCode} syllabus`,
      `${course.name} Semester 1 to ${course.totalSemesters} Patna University`,
      `Patna University ${course.stream} syllabus`,
      `PU ${course.degree} syllabus PDF`,
    ],
    openGraph: {
      title: `${title} | Lazy PU`,
      description,
      url: `/syllabus/${course.id}/`,
    },
  };
}

export default async function CourseSemesterSelectPage({ params }: CoursePageProps) {
  const { courseId } = await params;
  const course = puCompleteSyllabusData.find((c) => c.id === courseId);

  if (!course) {
    notFound();
  }

  return <CourseSemesterView course={course} />;
}
