#!/bin/bash
# Install security dependencies
npm install dompurify sanitize-html --save

# Install quality dependencies
npm install @testing-library/user-event --save-dev

# Install Storybook
npx storybook@latest init --skip-install

echo "Dependencies installed successfully!"
