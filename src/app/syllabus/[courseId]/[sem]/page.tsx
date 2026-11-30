import React from 'react';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { puCompleteSyllabusData } from '@/data/puSyllabusComplete';
import { SemesterDetailView } from '@/components/SemesterDetailView';

interface SemesterPageProps {
  params: Promise<{
    courseId: string;
    sem: string;
  }>;
}

export function generateStaticParams() {
  const paramsList: { courseId: string; sem: string }[] = [];

  puCompleteSyllabusData.forEach((course) => {
    course.semesters.forEach((s) => {
      paramsList.push({
        courseId: course.id,
        sem: `sem-${s.semester}`,
      });
    });
  });

  return paramsList;
}

export async function generateMetadata({ params }: SemesterPageProps): Promise<Metadata> {
  const { courseId, sem } = await params;
  const course = puCompleteSyllabusData.find((c) => c.id === courseId);
  const semesterNumber = parseInt(sem.replace('sem-', ''), 10);
  const semesterData = course?.semesters.find((s) => s.semester === semesterNumber);

  if (!course || !semesterData) {
    return {
      title: 'Semester Syllabus Not Found',
    };
  }

  const paperNames = semesterData.papers.slice(0, 4).map((p) => p.name).join(', ');
  const title = `Patna University ${course.name} Semester ${semesterNumber} Syllabus`;
  const description = `Complete Patna University ${course.name} (${course.shortCode}) Semester ${semesterNumber} syllabus: ${paperNames}. View unit-wise topics, credits, marks, and reference books on Lazy PU.`;

  return {
    title,
    description,
    alternates: {
      canonical: `/syllabus/${course.id}/sem-${semesterNumber}/`,
    },
    keywords: [
      `Patna University ${course.name} Semester ${semesterNumber} syllabus`,
      `PU ${course.shortCode} Sem ${semesterNumber} syllabus`,
      ...semesterData.papers.map((p) => `${p.name} Patna University`),
    ],
    openGraph: {
      title: `${title} | Lazy PU`,
      description,
      url: `/syllabus/${course.id}/sem-${semesterNumber}/`,
    },
  };
}

export default async function SemesterSyllabusPage({ params }: SemesterPageProps) {
  const { courseId, sem } = await params;
  const course = puCompleteSyllabusData.find((c) => c.id === courseId);

  if (!course) {
    notFound();
  }

  const semesterNumber = parseInt(sem.replace('sem-', ''), 10);
  if (isNaN(semesterNumber) || semesterNumber < 1 || semesterNumber > course.totalSemesters) {
    notFound();
  }

  const semesterData = course.semesters.find((s) => s.semester === semesterNumber);
  if (!semesterData) {
    notFound();
  }

  return (
    <SemesterDetailView
      course={course}
      semesterNumber={semesterNumber}
    />
  );
}
