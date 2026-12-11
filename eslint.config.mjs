import nextVitals from 'eslint-config-next/core-web-vitals';
import nextTypescript from 'eslint-config-next/typescript';

const config = [
  ...nextVitals,
  ...nextTypescript,
  {
    rules: {
      'react-hooks/set-state-in-effect': 'off',
      'react-hooks/refs': 'off',
      'import/no-anonymous-default-export': 'off',
      // 타입 검사를 끄는 주석과 any 는 쓰지 않는다. 예전에 @ts-nocheck 39개가 실제 오류를 가리고 있었다.
      '@typescript-eslint/ban-ts-comment': [
        'error',
        { 'ts-nocheck': true, 'ts-ignore': true, 'ts-expect-error': true },
      ],
      '@typescript-eslint/no-explicit-any': 'error',
    },
  },
  {
    // 데이터 갱신 스크립트는 node 로 바로 실행하는 CommonJS 다
    files: ['scripts/**/*.js'],
    rules: { '@typescript-eslint/no-require-imports': 'off' },
  },
];

export default config;
