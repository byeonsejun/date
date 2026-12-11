import { Component, type ReactNode } from 'react';
import MapError from './MapError';

/** 구글 지도 안에서 난 오류가 날씨와 추천까지 지우지 않게 지도 칸에서 막는다. */
export default class MapErrorBoundary extends Component<
  { children: ReactNode },
  { failed: boolean }
> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  render() {
    return this.state.failed ? <MapError /> : this.props.children;
  }
}
