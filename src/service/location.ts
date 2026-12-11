import { readFile } from 'fs/promises';
import path from 'path';
import type { PlaceSources } from '@/types/place';

const readData = async (file: string) =>
  JSON.parse(await readFile(path.join(process.cwd(), 'data', file), 'utf-8'));

let sources: Promise<PlaceSources> | undefined;

/** 서울시 원본 세 파일. 약 4MB 라 서버(빌드)에서만 읽고 브라우저에는 구 하나씩 나눠 준다. */
export function getPlaceSources(): Promise<PlaceSources> {
  sources ??= Promise.all([
    readData('culturalSpace.json'),
    readData('park.json'),
    readData('dodreamgil.json'),
  ]).then(([culturalSpaceInfo, parkInfo, dodreamgilInfo]) => ({
    culturalSpaceInfo,
    parkInfo,
    dodreamgilInfo,
  }));
  return sources;
}
