import globals from 'globals';
import qualityPlugin from './eslint-rules/index.cjs';

export default [
  {
    ignores: [
      'node_modules/**',
      'tests/**',
      'scripts/**',
      'public/**',
      'dist/**',
      'backups/**',
      'uploads/**',
      'installer/**',
      'tools/**',
      'docs/**',
      'scratch/**',
      '.wwebjs_auth/**',
      '.wwebjs_cache/**'
    ]
  },
  {
    files: ['server.js', 'db.js', 'lib/**/*.js', 'routes/**/*.js', 'services/**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'commonjs',
      globals: {
        ...globals.node
      }
    },
    plugins: {
      quality: qualityPlugin
    },
    rules: {
      'quality/max-lines': ['error', { max: 350 }],
      'no-const-assign': 'error',
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-unreachable': 'error',
      'valid-typeof': 'error',
      'no-empty': ['warn', { allowEmptyCatch: false }],
      'no-unused-vars': ['warn', { args: 'none', varsIgnorePattern: '^_' }]
    }
  },
  {
    files: ['js/**/*.js'],
    languageOptions: {
      ecmaVersion: 2024,
      sourceType: 'script',
      globals: {
        ...globals.browser
      }
    },
    plugins: {
      quality: qualityPlugin
    },
    rules: {
      'quality/max-lines': ['error', { max: 350 }],
      'no-const-assign': 'error',
      'no-dupe-keys': 'error',
      'no-dupe-args': 'error',
      'no-unreachable': 'error',
      'valid-typeof': 'error',
      'no-empty': ['warn', { allowEmptyCatch: false }],
      'no-unused-vars': 'off'
    }
  }
];
