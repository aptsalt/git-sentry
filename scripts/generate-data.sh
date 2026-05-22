#!/bin/bash
# Generate real review data by running git-sentry on brainrot-index
# Each iteration: modify files, stage, run review, revert

REPO="C:/Users/deepc/brainrot-index"
CLI="C:/Users/deepc/git-sentry/cli/dist/cli.js"
cd "$REPO"

# Save current branch
ORIG_BRANCH=$(git rev-parse --abbrev-ref HEAD)
git checkout -b data-gen-temp 2>/dev/null || git checkout data-gen-temp

echo "=== Generating git-sentry review data ==="
echo ""

# Helper: add a comment to a file to create a diff
tweak() {
  local file=$1
  echo "// git-sentry data gen $(date +%s)" >> "$file"
}

# Helper: run review on staged files
run_review() {
  local label=$1
  shift
  echo "--- Review $label: $@ ---"
  git add "$@" 2>/dev/null
  node "$CLI" add "$@" 2>&1 | tail -20
  git checkout -- "$@" 2>/dev/null
  git reset HEAD "$@" 2>/dev/null
  echo ""
}

# Review 1: Clean components
echo "=== Review 1/10: Clean UI components ==="
tweak src/components/nav.tsx
tweak src/components/theme-toggle.tsx
tweak src/components/share-buttons.tsx
tweak src/components/floating-emojis.tsx
run_review "1" src/components/nav.tsx src/components/theme-toggle.tsx src/components/share-buttons.tsx src/components/floating-emojis.tsx

# Review 2: API route (has some patterns)
echo "=== Review 2/10: API route ==="
tweak src/app/api/score/route.ts
tweak src/lib/dimensions.ts
tweak src/lib/storage.ts
run_review "2" src/app/api/score/route.ts src/lib/dimensions.ts src/lib/storage.ts

# Review 3: Page components
echo "=== Review 3/10: Page components ==="
tweak src/app/page.tsx
tweak src/app/layout.tsx
tweak src/app/history/page.tsx
tweak src/app/leaderboard/page.tsx
run_review "3" src/app/page.tsx src/app/layout.tsx src/app/history/page.tsx src/app/leaderboard/page.tsx

# Review 4: Interactive components
echo "=== Review 4/10: Interactive components ==="
tweak src/components/input-form.tsx
tweak src/components/score-card.tsx
tweak src/components/animated-counter.tsx
tweak src/components/sparkline.tsx
run_review "4" src/components/input-form.tsx src/components/score-card.tsx src/components/animated-counter.tsx src/components/sparkline.tsx

# Review 5: Loading and typewriter
echo "=== Review 5/10: Animation components ==="
tweak src/components/loading-brain.tsx
tweak src/components/typewriter.tsx
tweak src/app/not-found.tsx
run_review "5" src/components/loading-brain.tsx src/components/typewriter.tsx src/app/not-found.tsx

# Review 6: Full app scan
echo "=== Review 6/10: Core app files ==="
tweak src/app/page.tsx
tweak src/app/api/score/route.ts
tweak src/lib/sounds.ts
tweak src/lib/dimensions.ts
tweak src/lib/storage.ts
run_review "6" src/app/page.tsx src/app/api/score/route.ts src/lib/sounds.ts src/lib/dimensions.ts src/lib/storage.ts

# Review 7: Just lib files
echo "=== Review 7/10: Library utilities ==="
tweak src/lib/sounds.ts
tweak src/lib/storage.ts
tweak src/lib/dimensions.ts
run_review "7" src/lib/sounds.ts src/lib/storage.ts src/lib/dimensions.ts

# Review 8: Leaderboard + history
echo "=== Review 8/10: Data pages ==="
tweak src/app/leaderboard/page.tsx
tweak src/app/history/page.tsx
tweak src/components/score-card.tsx
tweak src/components/share-buttons.tsx
run_review "8" src/app/leaderboard/page.tsx src/app/history/page.tsx src/components/score-card.tsx src/components/share-buttons.tsx

# Review 9: Form + API (security-relevant)
echo "=== Review 9/10: Form + API ==="
tweak src/components/input-form.tsx
tweak src/app/api/score/route.ts
tweak src/app/api/og/route.tsx
tweak src/components/nav.tsx
run_review "9" src/components/input-form.tsx src/app/api/score/route.ts src/app/api/og/route.tsx src/components/nav.tsx

# Review 10: Layout + global
echo "=== Review 10/10: Layout + global ==="
tweak src/app/layout.tsx
tweak src/app/page.tsx
tweak src/components/floating-emojis.tsx
tweak src/components/loading-brain.tsx
tweak src/components/typewriter.tsx
run_review "10" src/app/layout.tsx src/app/page.tsx src/components/floating-emojis.tsx src/components/loading-brain.tsx src/components/typewriter.tsx

# Cleanup
git checkout -- . 2>/dev/null
git checkout "$ORIG_BRANCH" 2>/dev/null
git branch -D data-gen-temp 2>/dev/null

echo ""
echo "=== Done! Check: git-sentry status ==="
node "$CLI" status
