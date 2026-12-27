/* Config do Vitest: os testes de núcleo/análise/exportação/receita, headless (sem browser). */
import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/**/*.test.ts'],
    watch: false,
    /* o trovão calcula receitas longas, e com os gates em paralelo um teste dele passa dos 5 s do padrão */
    testTimeout: 30000,
  },
});
