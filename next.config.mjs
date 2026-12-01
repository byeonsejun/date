import bundleAnalyzer from '@next/bundle-analyzer';

const withBundleAnalyzer = bundleAnalyzer({
  enabled: process.env.ANALYZE === 'true',
});

/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    localPatterns: [
      {
        pathname: '/assets/**',
      },
      {
        pathname: '/api/restaurants',
      },
    ],
    // next/image 로 그리는 외부 이미지는 OpenWeather 날씨 아이콘뿐이다.
    // 맛집 사진은 자체 프록시(/api/restaurants)를 거치고, 공원·문화공간 사진은 일반 <img> 로 그린다.
    // 쓰지 않는 호스트까지 열어 두면 남의 이미지를 이 사이트 비용으로 변환시킬 수 있어 아이콘 경로만 연다(ADR 0007).
    remotePatterns: [
      {
        protocol: 'https',
        hostname: 'openweathermap.org',
        pathname: '/img/wn/**',
        search: '',
      },
    ],
  },
  reactStrictMode: false,
};

export default withBundleAnalyzer(nextConfig);
