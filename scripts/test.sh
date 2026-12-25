#!/bin/bash
#
# Run the integration's pytest suite and end with one summary line.
#
# Works from the main checkout or any worktree: the test venv lives only in
# the main checkout (.venv-test), so it is found through git's common dir.
# HA_URL and HA_TOKEN are unset because some tests read them and must never
# reach a real box; only --live keeps them. The cache provider is off so parallel runs in several
# worktrees do not fight over .pytest_cache.
#
# Usage:
#   scripts/test.sh                      whole suite, 5 files at a time
#   scripts/test.sh --live               only the tests that talk to a running
#                                        Home Assistant; set HA_URL and HA_TOKEN
#                                        to a throwaway one, never to a real home
#   scripts/test.sh tests/test_foo.py    some files
#   scripts/test.sh tests -k delta       any pytest arguments
#   scripts/test.sh -v ...               full pytest output instead of the summary
#   scripts/test.sh --help               this text; runs nothing
#
# A run in which no test passed or failed is FAILED: pytest itself calls it a
# success when every test was skipped or it only printed something.
#
# Last line is always:
#   RESULT: PASS|FAILED exit=N passed=N failed=N errors=N log=<path>

set -u

case "${1:-}" in
    -h|--help) awk 'NR > 1 && !/^#/ { exit } NR > 2 { sub(/^# ?/, ""); print }' "$0"; exit 0 ;;
esac

verbose=0
live=0
if [ "${1:-}" = "--live" ]; then
    live=1
    shift
    if [ -z "${HA_URL:-}" ] || [ -z "${HA_TOKEN:-}" ]; then
        echo "RESULT: FAILED exit=2 reason=set-HA_URL-and-HA_TOKEN"
        exit 2
    fi
fi
if [ "${1:-}" = "-v" ] || [ "${1:-}" = "--verbose" ]; then
    verbose=1
    shift
fi

root=$(git rev-parse --show-toplevel 2>/dev/null) || { echo "RESULT: FAILED exit=2 reason=not-in-git-repo"; exit 2; }
common=$(git rev-parse --path-format=absolute --git-common-dir 2>/dev/null)
main_root=$(dirname "$common")
py="$main_root/.venv-test/bin/python"
if [ ! -x "$py" ]; then
    echo "RESULT: FAILED exit=2 reason=no-venv ($py missing)"
    exit 2
fi

log_dir="${TMPDIR:-/tmp}"
log_dir="${log_dir%/}/ha-int-tests"
mkdir -p "$log_dir"
log="$log_dir/$(basename "$root")-$(date +%Y%m%d-%H%M%S)-$$.log"

cd "$root" || exit 2

# The live tests share one Home Assistant, so they run one after another. The
# whole suite spreads its files over 5 processes when pytest-xdist is installed
# (146 s became under a minute); a file is never split, because the tests of
# one file may share state.
# The fixed hash seed gives every process the same list of tests: some build
# their cases from a set.
clean=(-u HA_URL -u HA_TOKEN PYTHONHASHSEED=0)
if [ "$live" -eq 1 ]; then
    clean=(PYTHONHASHSEED=0)
    if [ "$#" -eq 0 ]; then
        # shellcheck disable=SC2046  # test file names have no spaces
        set -- $(grep -lE '\bbase_url\b' tests/test_*.py)
    fi
elif [ "$#" -eq 0 ]; then
    set -- tests
    "$py" -c 'import xdist' 2>/dev/null && set -- -n 5 --dist loadfile tests
fi
if [ "$verbose" -eq 1 ]; then
    env "${clean[@]}" "$py" -m pytest -q -p no:cacheprovider "$@" 2>&1 | tee "$log"
    code=${PIPESTATUS[0]}
else
    env "${clean[@]}" "$py" -m pytest -q -p no:cacheprovider -rfE "$@" >"$log" 2>&1
    code=$?
    # Failing and erroring test ids, then pytest's own summary line.
    grep -E '^(FAILED|ERROR) ' "$log" | head -40
    tail -1 "$log"
fi

summary=$(tail -1 "$log")
count() { echo "$summary" | grep -oE "[0-9]+ $1" | head -1 | grep -oE '^[0-9]+' || echo 0; }
passed=$(count passed)
failed=$(count failed)
errors=$(count 'errors?')

reason=
if [ "$code" -eq 0 ] && [ "$passed" -eq 0 ]; then
    code=1
    reason=" reason=no-tests-ran"
fi
if [ "$code" -eq 0 ]; then state=PASS; else state=FAILED; fi
echo "RESULT: $state exit=$code$reason passed=$passed failed=$failed errors=$errors log=$log"
exit "$code"
