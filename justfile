set shell := ["bash", "-euo", "pipefail", "-c"]

default:
  @just --list

install:
  npm ci

verify:
  npm run lint
  npm run check
  npm test
  npm run build

a11y:
  npm run build
  npm run test:a11y

deploy:
  npm run verify
  npx wrangler deploy
