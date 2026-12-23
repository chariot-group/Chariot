#!/usr/bin/env bash
# Runs shellcheck and the bats tests of tools/deploy in a Linux container.
# usage: tools/deploy/tests/run.sh
set -Eeuo pipefail
here="$(cd "$(dirname "$0")/.." && pwd)"
docker build -q -t chariot-deploy-tests "$here/tests" >/dev/null
docker run --rm -v "$here:/work:ro" chariot-deploy-tests \
  bash -c 'shellcheck bin/*.sh tests/run.sh && bats tests'
