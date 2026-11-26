#!/bin/sh
# usage: env CLOUDFLARE_API_TOKEN CLOUDFLARE_ACCOUNT_ID MIRROR_SECRET MIRROR_PROJECT ; ./deploy.sh
set -e
rm -rf site && mkdir -p "site/$MIRROR_SECRET"
cp noto-400.woff noto-600.woff "site/$MIRROR_SECRET/"
printf '<!DOCTYPE html><meta charset="utf-8"><meta name="robots" content="noindex"><title>404</title>' > site/404.html
printf 'User-agent: *\nDisallow: /\n' > site/robots.txt
npx -y wrangler@3 pages deploy site --project-name="$MIRROR_PROJECT" --branch=main --commit-dirty=true
