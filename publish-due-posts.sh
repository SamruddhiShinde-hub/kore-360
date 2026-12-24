#!/bin/sh
# Puts scheduled blog posts live. If a post on main is due but missing from
# the live sitemap, pushes one empty commit so Vercel rebuilds the site, then
# waits for it to appear. Does nothing when nothing is due, so it is safe to
# run at any time. Works only on origin/main: local files, branches and
# unpushed work are never touched, and it never force-pushes.
#
#   sh publish-due-posts.sh          publish what is due
#   sh publish-due-posts.sh --check  only report
set -eu
cd "$(dirname "$0")"
tmp=$(mktemp -d); trap 'rm -rf "$tmp"' EXIT

git fetch -q origin main
base=$(git rev-parse FETCH_HEAD)
git archive "$base" package.json blog-build.js publish-due-posts.js src/blogData.js src/pages/blog | tar -x -C "$tmp"

due() { (cd "$tmp" && node publish-due-posts.js); }
status=$(due); echo "$status"
case "$status" in "Nothing due."*) exit 0 ;; esac
[ "${1:-}" = "--check" ] && exit 0

# A publish commit from the last 8 minutes is still deploying: just wait for it.
age=$(( $(date +%s) - $(git log -1 --format=%ct "$base") ))
if git log -1 --format=%s "$base" | grep -q '^publish: ' && [ "$age" -lt 480 ]; then
  echo "A publish deployment is already on its way."
else
  commit=$(git commit-tree "$base^{tree}" -p "$base" -m "publish: ${status#Due but not live: }")
  git push -q origin "${commit}:refs/heads/main"
  echo "Pushed $commit"
fi

i=0
while [ $i -lt 30 ]; do
  sleep 15; i=$((i + 1))
  if [ "$(due)" = "Nothing due." ]; then echo "LIVE: ${status#Due but not live: }"; exit 0; fi
done
echo "FAILED: pushed, but not live after 7 minutes. Check the Vercel deployment." >&2
exit 1
