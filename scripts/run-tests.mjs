import { execSync } from 'node:child_process';
import fs from 'node:fs';
import path from 'node:path';

const buildDir = path.resolve(process.cwd(), '.test-build');

try {
  fs.rmSync(buildDir, { recursive: true, force: true });
  execSync('npx tsc -p tsconfig.test.json', { stdio: 'inherit' });
  execSync('node --test .test-build/tests/regression.test.js', { stdio: 'inherit' });
} finally {
  fs.rmSync(buildDir, { recursive: true, force: true });
}
