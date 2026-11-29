/* Config do Vitest: os testes de núcleo/análise/exportação/receita, headless (sem browser). */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    watch: false,
  },
});
