#!/usr/bin/env bash
# Reproduces every output quoted in teardown.md. Needs Node 22+, Python 3.12+, PostgreSQL 16 (database "sikka", table from pair5/setup.sql).
set -u; cd "$(dirname "$0")"; mkdir -p evidence
PSQL="${PSQL:-psql -d sikka}"
node pair1/original.js > evidence/pair1_original.txt 2>&1
{ node pair1/compare.js; node --test pair1/gst.test.js 2>&1 | grep -E "^(ok|not ok|# (tests|pass|fail))"; } > evidence/pair1_fixed.txt 2>&1
{ node pair2/original.js 2>&1 | head -8; echo "exit=${PIPESTATUS[0]}"; } > evidence/pair2_original.txt 2>&1
{ node pair2/legacy_demo.js; node --test pair2/pan.test.js 2>&1 | grep -E "^(ok|not ok|# (tests|pass|fail))"; } > evidence/pair2_fixed.txt 2>&1
python3 pair3/original.py > evidence/pair3_original.txt 2>&1
(cd pair3 && python3 test_emi.py 2>&1 | tail -3) > evidence/pair3_fixed.txt 2>&1
node pair4/diagnose.js > evidence/pair4_diagnosis.txt 2>&1
$PSQL -f pair5/original.sql > evidence/pair5_original.txt 2>&1
$PSQL -f pair5/fixed.sql > evidence/pair5_fixed.txt 2>&1
echo "evidence/ written"
