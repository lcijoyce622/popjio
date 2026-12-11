import withNuxt from './.nuxt/eslint.config.mjs'
import prettier from 'eslint-config-prettier'

export default withNuxt(
  { rules: { 'vue/no-v-html': 'error' } },
  {
    files: ['app/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '~~/server/*',
                '@@/server/*',
                '**/server/*',
                '~~/tools/*',
                '@@/tools/*',
                '**/tools/*',
              ],
              message: 'app/ 不能引用 server/ 或 tools/(docs/architecture.md)',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['shared/**'],
    rules: {
      'no-restricted-syntax': [
        'error',
        {
          selector: 'CallExpression[callee.name=/^use(RuntimeConfig|AppConfig)$/]',
          message: 'shared/ 不讀站台設定,設定由上層當參數傳入(docs/architecture.md)',
        },
      ],
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '~/*',
                '@/*',
                '**/app/*',
                '~~/server/*',
                '@@/server/*',
                '**/server/*',
                '~~/tools/*',
                '@@/tools/*',
                '**/tools/*',
              ],
              message: 'shared/ 只能引用 shared/(docs/architecture.md)',
            },
            {
              regex: '^#(app|imports)(/|$)',
              message: 'shared/ 只能引用 shared/(docs/architecture.md)',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['server/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['~/*', '@/*', '**/app/*', '~~/tools/*', '@@/tools/*', '**/tools/*'],
              message: 'server/ 不能引用 app/ 或 tools/(docs/architecture.md)',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['tools/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: ['~/*', '@/*', '**/app/*', '~~/server/*', '@@/server/*', '**/server/*'],
              message: 'tools/ 不能引用 app/ 或 server/(docs/architecture.md)',
            },
          ],
        },
      ],
    },
  },
  {
    files: ['scripts/**'],
    rules: {
      'no-restricted-imports': [
        'error',
        {
          patterns: [
            {
              group: [
                '~/*',
                '@/*',
                '**/app/*',
                '~~/server/*',
                '@@/server/*',
                '**/server/*',
                '~~/tools/*',
                '@@/tools/*',
                '**/tools/*',
              ],
              message: 'scripts/ 不能引用 app/、server/、tools/(docs/architecture.md)',
            },
          ],
        },
      ],
    },
  },
  prettier,
)
