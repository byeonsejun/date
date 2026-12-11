/** react-stars 는 타입을 주지 않는다. 이 앱이 쓰는 속성만 적는다. */
declare module 'react-stars' {
  import type { ComponentType } from 'react';

  type ReactStarsProps = {
    count?: number;
    value?: number;
    size?: number;
    color1?: string;
    color2?: string;
    edit?: boolean;
  };

  const ReactStars: ComponentType<ReactStarsProps>;
  export default ReactStars;
}
