# What the finger sees

A picture that is clear to the eye is often mush to a fingertip. This app shows a drawing the way one fingertip gets it, then repairs it: fewer details, wider gaps, raised dots for small marks.

## Run it

Needs Node.js. No packages to install.

    node serve.js      # then open http://localhost:5178
    node --test        # the tests

## What the repair does

- Lines closer than 3.2 mm (clear space) are cut back; a mark that would lose more than half is removed.
- Lines that cross or meet stay connected.
- The biggest outline is kept first; details give way to it.
- Small marks become raised dots; lines are drawn 1.6 mm wide.

## Name and files

A name is written under the picture in uncontracted braille, English or Hungarian (patterns from the liblouis table `hu-hu-g1.ctb`). Download an STL plate (130 x 144 mm, lines 1.2 mm high) or an A4 SVG for swell paper, printed at 100%.

## Hosting

`amplify.jsonc` is for AWS Amplify Gen 3: `node build.mjs` copies the site into `dist/`, and `migrations/` creates the database of the shared shelf. A trial (preview) version was deployed on 30 December 2026.

## The shared shelf

Others feel a picture one fingertip at a time, guess it, and see how often it was recognised. No sign-in and no personal data. A new picture stays hidden until someone sets `approved` on it. The page calls the Data API with `fetch` (no packages). `node serve.js` gives a practice shelf in memory.

## Limits

- Line drawings only: no photos or filled shapes.
- A single pen stroke that doubles back on itself is not noticed.
- Busy drawings (the bicycle) can lose a part that matters.
- The fingertip view is a model, not a measurement. The 3.2 mm gap and the 2.6 mm blur still have to be checked on paper by people who feel the print.
- Braille: Hungarian compound words where s and z meet are not told apart from "sz". No braille reader has checked it yet.
- The shelf stops at 100 pictures waiting for approval and 50,000 guesses; there is no limit per visitor. Access rules were tried by hand on the preview; the AWS security lint has not run.
- The STL has not been opened in a slicer or printed yet.

## License

MIT, see LICENSE. Built for the AWS Amplify your Ideas Competition with Claude Code (an AI assistant) and the AWS Amplify skill.
