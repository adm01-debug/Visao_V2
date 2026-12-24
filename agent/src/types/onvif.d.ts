// A lib `onvif` nao publica tipos proprios nem tem pacote @types/onvif.
// Declaracao ambiente minima so para destravar o tsc; os usos reais em
// discover.ts seguem validados em runtime, nao em tipo.
declare module 'onvif';
