/// <reference types="vite/client" />
/// <reference types="vite-plugin-pwa/client" />

declare const __APP_VERSION__: string;
declare const __APP_BUILD_TIME__: number;
declare const __DEFAULT_GITHUB_REPO__: string;
declare const __DEFAULT_API_URL__: string;

declare module 'an-array-of-english-words' {
  const words: string[];
  export default words;
}
