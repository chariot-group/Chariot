# react-chrome-mockup (vendored)

Pixel-accurate Chrome browser mockup (MIT), vendored from
[`react-chrome-mockup@0.1.0`](https://www.npmjs.com/package/react-chrome-mockup).

The npm package only declares an `exports.import` condition (no `default`/`require`),
which Turbopack/Next cannot resolve reliably — hence the in-repo copy under
`src/vendor/react-chrome-mockup/`.
