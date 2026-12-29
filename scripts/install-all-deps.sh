#!/bin/bash

echo "🚀 Instalando todas as dependências necessárias..."

# Dependências de Segurança
echo ""
echo "📦 Dependências de Segurança:"
npm install dompurify sanitize-html

# Dependências de Qualidade
echo ""
echo "📦 Dependências de Qualidade:"
npm install -D @testing-library/user-event cypress

# Dependências Storybook
echo ""
echo "📦 Dependências Storybook:"
npm install -D @storybook/react-vite @storybook/addon-essentials @storybook/addon-a11y @storybook/addon-interactions @storybook/test

echo ""
echo "✅ Todas as dependências instaladas com sucesso!"
echo ""
echo "📋 Próximos passos:"
echo "   1. npm run build (para verificar)"
echo "   2. npm run test (para rodar testes)"
echo "   3. npm run storybook (para ver stories)"
