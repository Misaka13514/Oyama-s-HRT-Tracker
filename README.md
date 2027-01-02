<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/hero-dark.png" />
    <img src="./docs/images/hero-light.png" alt="HRT Tracker on a phone: the current estimated estradiol level, today's dose and the hormone level timeline, next to a month of estradiol levels" />
  </picture>
</p>

<p align="center">
  <b>English</b>
  &nbsp;&nbsp;&nbsp;
  <a href="./docs/README.zh-CN.md">简体中文</a>
</p>

<p align="center">
  Log your HRT doses and see the hormone levels they produce. Private, open source and free of charge.
</p>

<p align="center">
  <a href="https://hrt.apeiria.net"><b>Open in your browser</b></a>
</p>

> [!NOTE]
> This repository is a self-hosted fork of `SmirnovaOyama/Oyama-s-HRT-Tracker` running on Cloudflare Workers. Docker and desktop builds are not maintained here.

# Table of Contents

- [Introduction](#introduction)
- [Features](#features)
  - [Why it is different](#why-it-is-different)
  - [Hormone levels](#hormone-levels)
  - [Doses and plans](#doses-and-plans)
  - [Lab results](#lab-results)
  - [Supplies](#supplies)
  - [Backup and sharing](#backup-and-sharing)
  - [Where the model comes from](#where-the-model-comes-from)
- [Command-line tools](#command-line-tools)
- [Self-hosting](#self-hosting)
- [Contributing](#contributing)
- [For AI contributors](#for-ai-contributors)
- [Maintainers](#maintainers)
- [Legal](#legal)

# Introduction

**HRT Tracker** is a privacy-focused tool for logging hormone replacement therapy and simulating the hormone levels your doses produce. It has a feminizing mode (estradiol, plus cyproterone acetate and other adjuncts) and a masculinizing mode (testosterone, plus blockers and aromatase inhibitors), and it can log user-named custom medications too.

**Runs in the browser, as an installable app, or on Cloudflare Workers.**

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="./docs/images/gallery-dark.png" />
    <img src="./docs/images/gallery-light.png" alt="Six screens of the app: overview, hormone level timeline, what-if, dose history, lab results and logging a dose" />
  </picture>
</p>

From left to right: the overview with the current estimate, a month of estradiol levels, the what-if planner, the dose history, lab results next to the model, and logging a new dose. The screenshots use sample records; to make them again, see [design/readme](./design/readme/README.md).

> [!WARNING]
> **Not medical advice.** This app shows estimates from a pharmacokinetic model. They can differ substantially from your real hormone levels and are no substitute for blood tests or a clinician. Do not start, stop or change any medication based on this app alone.

# Features

## Why it is different

- **Private by default**: your records stay in your browser unless you turn on cloud backup or make a share link, and both are end-to-end encrypted.
- **Open source**: every line is public under the MIT License, so anyone can check how the estimates are made.
- **Free**: no subscriptions, no paid features, no ads.
- **Available in nine languages**: Simplified Chinese, Traditional Chinese, Cantonese, English, Japanese, Korean, Turkish, Russian and Ukrainian.

## Hormone levels

- See the estimated level over time: estradiol in pg/mL, cyproterone acetate and other modeled adjuncts in ng/mL, and total testosterone in ng/dL
- Estradiol by injection (benzoate, valerate, cypionate, enanthate, and undecylate in beta), oral, sublingual, gel and patch
- Testosterone by injection (cypionate, enanthate, undecanoate) and gel
- Modeled adjuncts: oral progesterone, spironolactone, anastrozole, letrozole, exemestane, and depot leuprorelin/triptorelin; bicalutamide remains an opt-in model
- Log medroxyprogesterone acetate, raloxifene and custom medications (with your own name); they have no level model, so they draw no curve
- For sublingual doses, select how long the tablet is held (2 to 15 minutes) or enter a custom time
- Once enough lab results are logged, the timeline draws a typical-error band around the estimate

## Doses and plans

- Record what you take and how often; the overview shows what is due today and logs it with one tap
- Set your own target range in Settings, General, or turn it off; the overview, chart and forecast follow it on this device
- Turn on dose reminders on the Plan page: the browser notifies you at your chosen times, and the calendar file remains available
- Compare continuing the current regimen with a planned change in the what-if view
- Look back on a year: an animated pixel winter landscape grown from your doses and estimated levels, with its totals, estimated levels and lab results, to save as an image made on the device
- Save the overview or year in review as an image, choosing what it shows in a live preview before saving

## Lab results

- Log blood test results and see them on the curve next to the estimate
- Calibrate the estradiol model to you with EKF, OU-Kalman, MIPD, Full Bayes or Personal PK (a level per route, clearance and absorption speed, sampled with MCMC), or edit its parameters by hand
- Export a report as a PDF laid out in the app's design, with a current-medicines and latest-labs summary and doses grouped by month

## Supplies

- Track the remaining quantity of each medicine
- Logged doses are subtracted automatically, and the overview warns you before you run out

## Backup and sharing

- Back up to the cloud with end-to-end encryption, or export a file
- Share a read-only link to your dose history and curve; the key lives only in the link, and lab results, weight and account details are never included
- Read the [privacy notice](./docs/PRIVACY.md) for full details

## Where the model comes from

The estradiol pharmacokinetic model is based on `PKcore.swift` and `PKparameter.swift` by **@LaoZhong-Mihari**, from the **[HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test)** repository. Its three-compartment structure, two-part injection depot kinetics and sublingual absorption tiers come from there.

This project has since adjusted and extended the model: it adds testosterone (injection esters, gel and patch) for the masculinizing mode, cyproterone acetate on its own curve, and estradiol undecylate injections; it revises the gel and sublingual handling; and it can calibrate the estradiol curve against your lab results. See [Algorithm Explanation.md](./docs/Algorithm%20Explanation.md) for the details.

# Command-line tools

The offline tools live in the separate **[Oyama-s-HRT-Tracker-Tools](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools)** repository. [`hrt-tool`](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools/blob/main/tools/hrt-tool/README.md) is a pre-release command-line client for the same data:

- `status` shows the current estimate, the projected curve and recent blood tests;
- `add dose` records a dose interactively;
- `proxy socks5://…` connects through Tor or I2P, with DNS resolved by the proxy;
- the vault, sessions and named connections are encrypted at rest.

The CLI is experimental; the website does not depend on it and never handles OpenPGP keys or passphrases. Build and release downloads are in the [Tools repository](https://github.com/xunxunProjects/Oyama-s-HRT-Tracker-Tools).

# Self-hosting

This repository is deployed on [Cloudflare](#cloudflare) Workers. Docker and desktop builds are not maintained here.

## Cloudflare

`wrangler.toml` points at the maintainer's own database and bucket. Those IDs
only work inside the maintainer's Cloudflare account, so replace them with
resources you create in yours. Everything below runs from your clone of the
repository.

1. **Sign in**

   ```bash
   npm install
   npx wrangler login
   ```

2. **Create the database**

   ```bash
   npx wrangler d1 create hrt-tracker-prod
   ```

   Copy the `database_id` it prints into the `[[d1_databases]]` block of
   `wrangler.toml`, replacing the one there. Keep the name `hrt-tracker-prod`:
   the npm scripts below use it.

3. **Create the avatar bucket**

   ```bash
   npx wrangler r2 bucket create hrt-tracker-avatars
   ```

   Set `bucket_name` in the `[[r2_buckets]]` block to `hrt-tracker-avatars`
   (or whatever name you chose). R2 has to be enabled once in the Cloudflare
   dashboard before the first bucket can be created.

4. **Remove the preview blocks**

   Delete every `[[previews.*]]` block at the end of `wrangler.toml`. They point
   at the maintainer's preview database and are only used by pull request
   previews in Workers Builds. If you want previews too, create a second
   database and bucket and put their names and ID there instead.

5. **Create the tables**

   ```bash
   npm run wrangler:migrate:remote
   ```

   Run this again after pulling updates that add files to `migrations/`.

6. **Deploy**

   ```bash
   npm run build
   npx wrangler deploy
   ```

   Wrangler prints a `workers.dev` address. To use your own domain, add it under
   the Worker's Settings, Domains & Routes in the Cloudflare dashboard. If share
   links should use a different address than the one people open, set the
   variable `PUBLIC_APP_ORIGIN` (for example `https://hrt.example.com`).

7. **Set the secrets**

   Sign-in needs `JWT_SECRET`, so set it right after the first deploy.

   ```bash
   openssl rand -base64 48 | npx wrangler secret put JWT_SECRET
   # Optional built-in admin account, set both or neither
   npx wrangler secret put ADMIN_USERNAME
   npx wrangler secret put ADMIN_PASSWORD
   ```

   Dose reminders are offered once the Worker has a key pair for Web Push. Make
   it once and keep it; a new pair stops every device's reminders until the app
   is next opened there. The first command prints both keys. Run it only once:
   every run makes another pair, and two halves of different pairs do not work.

   ```bash
   npm run reminders:keys
   npx wrangler secret put VAPID_PUBLIC_KEY
   npx wrangler secret put VAPID_PRIVATE_KEY
   ```

To deploy on every push instead, connect your fork in the Worker's Settings,
Builds, with build command `npm run build` and deploy command
`npx wrangler deploy`, after committing the `wrangler.toml` changes above to
your fork.

## Attribution

If you deploy this app publicly, please:

1. **Keep the original algorithm credits**: Visibly link back to the [HRT-Recorder-PKcomponent-Test](https://github.com/LaoZhong-Mihari/HRT-Recorder-PKcomponent-Test) repository.

2. **Respect the license**: Ensure you follow any licensing terms associated with the original algorithm code.

# Contributing

Contributions are welcome, and you do not need to be a programmer to help. See [CONTRIBUTING.md](./.github/CONTRIBUTING.md) for running the app locally, a map of the code, adding a translation and making a release, and please follow the [Code of Conduct](./.github/CODE_OF_CONDUCT.md). To report a security problem, see [SECURITY.md](./.github/SECURITY.md).

# For AI contributors

If you are an AI agent working in this repository, read [docs/AI-GUIDE.md](./docs/AI-GUIDE.md) before changing code. It maps the repository structure and modules, the data and trust boundaries, the checks CI runs, and the rules for changing the model, database, API, and deployment scripts.

The guide is in English so different agents and tools can share one canonical reference. This README and [CONTRIBUTING.md](./.github/CONTRIBUTING.md) stay bilingual for people.

# Maintainers

<p align="center">
  <b>Maintainers</b>
  <br />
  everyone on this planet
  <br />
  The one cannot be defeated
  <br />
  <br />
  <b>Original model</b>
  <br />
  <a href="https://github.com/LaoZhong-Mihari">@LaoZhong-Mihari</a>
  <br />
  <br />
  <b><a href="https://github.com/Misaka13514/HRT-Tracker/graphs/contributors">Contributors</a></b>
  <br />
  <br />
  <a href="https://github.com/Misaka13514/HRT-Tracker/graphs/contributors">
    <img src="https://contrib.rocks/image?repo=Misaka13514/HRT-Tracker" alt="Contributors" />
  </a>
</p>

To report a bug or suggest an improvement, [open an issue](https://github.com/Misaka13514/HRT-Tracker/issues/new/choose).

Wishing steady progress and good health to everyone who uses this tool.

# Legal

**HRT Tracker is for information only and is not medical advice. Its estimates come from a model and can differ substantially from your real levels. Use it at your own risk, and consult a clinician about any change to your treatment.**

This project is released under the MIT License; see [LICENSE](./LICENSE). How your data is handled is described in the [privacy notice](./docs/PRIVACY.md).
