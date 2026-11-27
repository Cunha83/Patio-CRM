'use strict';

module.exports = {
  rules: {
    'max-lines': {
      meta: {
        type: 'layout',
        docs: { description: 'Enforce maximum line ceiling per file (350 lines).' },
        schema: [{
          type: 'object',
          properties: { max: { type: 'integer', minimum: 1 } },
          additionalProperties: false
        }]
      },
      create(context) {
        const option = context.options[0] || {};
        const max = option.max || 350;
        return {
          'Program:exit'(node) {
            const lines = context.sourceCode.lines.length;
            if (lines > max) {
              context.report({
                node,
                loc: { line: 1, column: 0 },
                message: `Arquivo tem ${lines} linhas, excedendo o teto modular de ${max} linhas.`
              });
            }
          }
        };
      }
    }
  }
};
