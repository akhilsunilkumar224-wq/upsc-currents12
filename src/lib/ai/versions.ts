// Pipeline, Schema, Prompt, and Cache Version Registry
import crypto from 'node:crypto';
import { SYLLABUS_REGISTRY_METADATA } from '../syllabus-data';
import { TAXONOMY_VERSION } from './taxonomy';
import { REFERENCE_BANK_VERSION } from '../static-references';

export const SCHEMA_VERSION = '2.0.0';
export const PIPELINE_PROMPT_VERSION = 'upsc-staged-v1.0.0';
export const STAGE1_PROMPT_VERSION = 's1-classify-v1.0.0';
export const STAGE2_PROMPT_VERSION = 's2-evidence-v1.0.0';
export const STAGE4_PROMPT_VERSION = 's4-synthesis-v1.0.0';
export const MENTOR_PROMPT_VERSION = 's7-mentor-v1.0.0';
export const MODEL_POLICY_VERSION = 'policy-v1.0.0';

export function computeContentHash(title: string, text: string, publisher: string): string {
  const normalized = [
    title.trim().replace(/\s+/g, ' '),
    publisher.trim().replace(/\s+/g, ' '),
    text.trim().replace(/\s+/g, ' ')
  ].join('\n');
  return crypto.createHash('sha256').update(normalized, 'utf-8').digest('hex').slice(0, 32);
}

export function computeCacheKey(
  contentHash: string,
  overrides?: {
    promptVersion?: string;
    schemaVersion?: string;
    syllabusVersion?: string;
    taxonomyVersion?: string;
    referenceBankVersion?: string;
    modelPolicyVersion?: string;
  }
): string {
  const parts = [
    contentHash,
    overrides?.promptVersion || PIPELINE_PROMPT_VERSION,
    overrides?.schemaVersion || SCHEMA_VERSION,
    overrides?.syllabusVersion || SYLLABUS_REGISTRY_METADATA.syllabusVersion,
    overrides?.taxonomyVersion || TAXONOMY_VERSION,
    overrides?.referenceBankVersion || REFERENCE_BANK_VERSION,
    overrides?.modelPolicyVersion || MODEL_POLICY_VERSION
  ];
  return crypto.createHash('sha256').update(parts.join('|'), 'utf-8').digest('hex').slice(0, 32);
}
