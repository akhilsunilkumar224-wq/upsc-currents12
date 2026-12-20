import { NextResponse } from 'next/server';
import { SYLLABUS_REGISTRY_METADATA, UPSC_SYLLABUS } from '@/lib/syllabus-data';
import { TAXONOMY_VERSION } from '@/lib/ai/taxonomy';

export async function GET() {
  return NextResponse.json({
    success: true,
    syllabusVersion: SYLLABUS_REGISTRY_METADATA.syllabusVersion,
    taxonomyVersion: TAXONOMY_VERSION,
    metadata: SYLLABUS_REGISTRY_METADATA,
    items: UPSC_SYLLABUS
  });
}
