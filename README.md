# Gary Lang website

The public website for the [Gary programming language](https://cyberman33.github.io/gary-lang-site/): language tour, in-browser playground, the [interactive Learn curriculum](https://cyberman33.github.io/gary-lang-site/learn), and install instructions.

Downloads are published under [Releases](https://github.com/cyberman33/gary-lang-site/releases).

## Develop

```
npm install
npm run dev      # http://localhost:3000
npm test         # browser-interpreter outputs + curriculum checks
```

## Build

```
npm run build:static   # static export to ./out (set STATIC_EXPORT=1 / BASE_PATH on Windows via env vars)
```

Pushes to `main` deploy automatically to GitHub Pages (the workflow runs `npm test` first).

## Syncing the Learn curriculum

The curriculum's source of truth is `gary-learn/lessons/` in the private
`gary-lang` repo. After changing lessons there, refresh the site copy:

```bash
cd <gary-lang>/gary-learn
cargo run --release -- --verify            # every lesson must stay green
cargo run --release -- --export lessons-export.json
node <this-repo>/scripts/sync-lessons.mjs lessons-export.json
npm test                                   # playground lessons must run in the browser sandbox
```

Then commit the regenerated `lib/learn/lessons.json`. Code lessons marked
`"playground": true` must run their starter error-free and their solution to
exactly `expected_stdout` inside the browser sandbox (`lib/gary/interp`) —
`npm test` enforces this, so a lesson that needs the real compiler (maps,
imports, bitwise, …) must NOT carry that flag.

## Content conventions

- Version, test count, release assets and download URLs live in `lib/site.ts` —
  bump `GARY_VERSION` there when a release ships; links follow automatically.
- Lesson content is never edited in this repo; it is generated.

## AI disclosure

Gary and this website were built by AI under human direction and guidance.

## License

MIT, Copyright (c) 2026 cyberman33. See [LICENSE](LICENSE). Each release includes a copy of the license with the binaries.
