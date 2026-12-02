#!/usr/bin/env bash
# Invoked only from reviewed, pinned main. Never check out or execute the bundle here.
set -euo pipefail
bundle=${1:?Expected a verified batch bundle}
[[ $BRANCH == 'arena/b0d3de78-projects' && $DAY =~ ^[0-9]{4}-[0-9]{2}-[0-9]{2}$ ]]
[[ $OLD =~ ^[a-f0-9]{40}$ && $NEW =~ ^[a-f0-9]{40}$ && $MAIN =~ ^[a-f0-9]{40}$ ]]
[[ $COUNT =~ ^(100|150|200|250|300)$ ]]
test "$(git rev-parse HEAD)" = "$MAIN"
git fetch --no-tags "$bundle" refs/evening/local-candidate
test "$(git rev-parse FETCH_HEAD)" = "$NEW"
git merge-base --is-ancestor "$OLD" "$NEW"
test "$(git rev-list --count "$OLD..$NEW")" = "$COUNT"
test -z "$(git rev-list -1 "$OLD" "$MAIN" -- "nightly/$DAY")"
git cat-file -e "$NEW:nightly/$DAY/index.html"

# Fetch and check the proof *before* the deadline. Hold the same runner at the
# gate rather than hoping GitHub will allocate a fresh runner at exactly 20:00.
python3 -I tools/studio/clock.py wait "$DAY"
# Heads may have changed while we waited. Read BOTH from the remote now, not
# from the checkout used for planning. Push only the audited SHA, never force.
refs=$(git ls-remote --exit-code origin "refs/heads/$BRANCH" refs/heads/main)
ref_oid() { awk -v ref="refs/heads/$1" '$2 == ref {print $1}' <<<"$refs"; }
if [[ $(ref_oid "$BRANCH") != "$OLD" || $(ref_oid main) != "$MAIN" ]]; then
  echo '::error::A tested remote head changed; discard this candidate and re-plan.' >&2
  exit 1
fi
python3 -I tools/studio/clock.py due "$DAY"
git -c core.hooksPath=/dev/null push origin "$NEW:refs/heads/$BRANCH"
test "$(git ls-remote --exit-code origin "refs/heads/$BRANCH" | cut -f1)" = "$NEW"
stamp=$(TZ=Asia/Kolkata date '+%F %T %Z')
printf 'Confirmed %s commits for %s at %s on %s (%s).\n' "$COUNT" "$DAY" "$stamp" "$BRANCH" "$NEW" | tee -a "$GITHUB_STEP_SUMMARY"
