# FitOS web

The shared Delta SDD Multirepo process lives in the sibling `fitos-docs`
repository. Start with `../fitos-docs/docs/dsdd.md`. Link new behavior to its
accepted cases and put each implementation plan under
`docs/plans/<proposal>/T<NN>-<name>.md`.

Use the Dockerfile for build and typecheck. Record these as technical checks.
Use the shared Compose environment to verify the user-visible flow.
