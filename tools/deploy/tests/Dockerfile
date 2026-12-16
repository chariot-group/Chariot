# Local test image for tools/deploy: same GNU userland as the servers and the CI runner.
FROM debian:bookworm-slim
RUN apt-get update -qq && apt-get install -y -qq --no-install-recommends bats shellcheck util-linux git jq ca-certificates \
  && rm -rf /var/lib/apt/lists/*
WORKDIR /work
