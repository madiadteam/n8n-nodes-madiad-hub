# How to send a change

Thank you for helping. You do not need perfect English: short, plain sentences are fine.

## Steps

1. Fork this repository on GitHub.
2. In your fork, make a new branch.
3. Make your change. Keep **one topic per pull request**: a small change is read faster.
4. Run the checks: `npm ci --ignore-scripts`, then `npm run build`, `npm run lint` and `npm test`.
5. Open a pull request to `main` and fill in the form.

## Finding something to work on

Look at the open issues, or bring your own idea. An issue with the label `set aside for interns` is kept for
the interns of MADIAD's program: you are welcome to comment there, but please do not start on it.

## What gets checked

- **check**: the build, the lint rules and the tests.
- **security-check**: it lists changes that need a careful read, for example workflow files, `package.json`
  and other package files, instructions for AI assistants, binary files, hidden characters, text that looks like a key, and new code that
  starts programs, runs text as code or opens a network address. A finding does not mean you did something
  wrong. It means a maintainer reads that part and decides.

On every pull request from outside, `security-check` starts at once. `check` starts after a maintainer
allows it to run.

## Who can merge

Nothing is merged without a review by MADIAD. Only MADIAD can merge and publish releases: nobody outside
MADIAD gets those rights.

## Rules for what you send

- **AI tools are allowed.** Say in the pull request which tool you used and for what. You are still
  responsible for every line: read it and test it.
- **Send only work you made yourself or are allowed to share.** If something comes from somewhere else,
  name the source and its licence.
- **Never include keys, passwords, tokens or real personal data**, also not in tests, examples,
  screenshots or commit messages.
- **Licence:** what you send is published under the licence of this repository ([MIT](LICENSE.md)).

## Security problems

Do not open a public issue or pull request for a security problem. Report it privately, as described in
[SECURITY.md](SECURITY.md).

## No promises

Sending a change does not promise payment, a job, a date or a time for an answer. We may ask for changes,
or decide not to merge.
