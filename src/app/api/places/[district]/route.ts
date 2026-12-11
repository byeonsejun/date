import { NextResponse } from 'next/server';
import { DISTRICT_SLUGS, districtNameBySlug } from '@/constants/districts';
import { getPlaceSources } from '@/service/location';
import { getPlaces } from '@/service/place';

/** 구 하나의 장소 목록. 25개 구를 빌드할 때 모두 만들어 CDN 에서 바로 준다. */
export const dynamic = 'force-static';
export const dynamicParams = false;

export const generateStaticParams = () => DISTRICT_SLUGS.map((district) => ({ district }));

export async function GET(_req: Request, { params }: { params: Promise<{ district: string }> }) {
  const name = districtNameBySlug((await params).district);
  if (!name) return NextResponse.json({ message: 'Unknown district' }, { status: 404 });
  return NextResponse.json(getPlaces('전체', name, await getPlaceSources()));
}
