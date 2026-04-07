# Deployment

`PPV-Base` deploys through `clasp` and GitHub Actions.

Recommended environment model:

- `dev` for shared developer verification
- `jirka-dev` for Jirka's isolated branch work
- `test` for integration and QA
- `prod` for approved production releases

Each environment should point to its own Apps Script project and keep a stable deployment ID.

GitHub Environments expected by the workflows:

- `dev`
- `jirka-dev`
- `test`
- `prod`

Environment variables:

- `GAS_SCRIPT_ID`
- `GAS_DEPLOYMENT_ID`

Environment secrets:

- `CLASPRC_JSON`

Helper scripts:

- `node scripts/write-clasp-config.js`
- `node scripts/validate-gas-project.js`
- `node scripts/deploy-gas.js`

Workflows:

- `.github/workflows/ci.yml`
- `.github/workflows/deploy-dev.yml`
- `.github/workflows/deploy-jirka-dev.yml`
- `.github/workflows/deploy-test.yml`
- `.github/workflows/deploy-prod.yml`

Recommended repository settings:

- use `dev` as the shared development branch if you want automatic DEV deploys
- protect `main`
- require pull requests before merge
- require approval for the `prod` environment
