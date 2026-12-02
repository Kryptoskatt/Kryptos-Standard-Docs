---
id: overview
title: Integrations API
sidebar_position: 1
---

# Integrations API

:::info Early access
The Integrations API is enabled per developer workspace and needs a **production** client. Request access from
the [Developer Portal](/docs/developer-portal#integrations-api-workspaces) or at
[support@kryptos.io](mailto:support@kryptos.io).
:::

Your customers' crypto data through one API. Your server creates a Kryptos workspace for each of your
customers, and Kryptos connects their wallets and exchanges, keeps them synced, and gives you their
transactions and holdings through one API. What you do with the data (display, analysis, your own
ledger or tax engine) is up to your product. Your customers never see Kryptos and never need a Kryptos
account: the workspaces belong to your app.

## What you get

| Layer | What Kryptos does for each workspace | Read more |
| --- | --- | --- |
| **Connections** | 5,000+ sources: wallet addresses on 100+ chains, exchange API keys, CSV uploads. First sync on connect, then kept up to date. | [Integrations](/docs/api/integrations) |
| **Transactions** | One normalised model for every source: incoming and outgoing assets, fees, a label (trade, deposit, staking reward…), priced per leg in the workspace's currency. Read and write. | [Transactions](/docs/api/transactions), [Ledgers](/docs/api/ledgers) |
| **Holdings** | Balances, DeFi positions, NFTs and liabilities as each exchange or chain reports them. | [Holdings](/docs/api/holdings) |

## What the workspace token can call

| Area | Access |
| --- | --- |
| Integrations, syncs, CSV uploads, credentials | Read and write |
| Transactions and ledgers | Read and write |
| Holdings, liabilities, DeFi, NFTs (as each exchange or chain reports them) | Read |
| Portfolios (only the default one, created for you) | Read |
| Labels, asset search | Read |
| Background tasks | Read, cancel |

The [API Reference](/docs/api-reference/kryptos-api) documents the endpoints you build on, with their
parameters. Account, settings, billing, balance and accounting endpoints return
`403 MACHINE_ROUTE_NOT_ALLOWED`.

## What it doesn't include

- **Computed balances, cost basis, gains and tax reports.** Kryptos doesn't compute them for these
  workspaces. Holdings come only from what each exchange or chain reports: their cost-basis and profit
  fields are empty (`0` or `null`), and a CSV-only account has no holdings.
- **Transfer matching.** A move between two of a customer's own accounts comes back as a separate
  withdrawal and deposit, not as one `transfer`.
- **Account features:** members, invites, workspace settings and billing are never available to a
  workspace token.

## How it works

1. **Create a workspace** for your customer: `POST /developer/workspaces` with your client ID and secret.
   You get back a `workspace_id` and a 24-hour `access_token`.
2. **Connect a wallet or exchange:** `POST /v1/integrations` with the workspace token. The first sync
   starts on its own.
3. **Wait for the sync:** poll `GET /v1/integrations/{id}` until `lastSyncStatus` is `completed`, or listen
   for the `integration.updated` [webhook](/docs/webhooks/setup).
4. **Read the data:** transactions, ledgers and holdings, all with the same token.

The [quickstart](/docs/integrations-api/quickstart) walks through these steps with real requests.

## The workspace token

Creating a workspace returns an **access token for that workspace only**. Use it as a bearer token on
`https://api-v2.kryptos.io/v1`, exactly like any other Kryptos access token.

- **Short-lived, renewable.** The token lasts 24 hours. Get a fresh one any time with
  `POST /developer/workspaces/{workspace_id}/token` and your client ID and secret: your client secret is
  the long-lived credential, so a leaked workspace token is useless within a day, and losing one never
  loses the workspace.
- **Fixed access.** Its scopes are set by Kryptos, whatever scopes your client has. The
  [API Reference](/docs/api-reference/kryptos-api) documents the endpoints you build on; account, settings,
  billing, balance and accounting endpoints return `403 MACHINE_ROUTE_NOT_ALLOWED`. Members, invites, workspace settings and billing are never available
  to it.
- **Revocable.** Suspect a leak? Get a fresh token with `revoke_existing: true` and every other token of
  that workspace stops at once. `POST /token/revoke` ends the workspace's access for good. If Kryptos
  switches your client off, every token it holds stops working on its next request.

## Limits

Kryptos sets these when it enables your developer workspace; the
[Developer Portal's Connected Accounts page](/docs/developer-portal#integrations-api-workspaces)
shows them.

| Limit | Default |
| --- | --- |
| Live workspaces per client | 100 |
| Transactions per workspace | 100,000 (you can lower it per workspace, not raise it) |
| Workspace creates per client | 30 per minute |
| Token issues per client | 120 per minute |

## Integrations API, Connect or OAuth?

- **Integrations API:** your customers, your workspaces, your server. No Kryptos account.
- **[Kryptos Connect](/docs/kryptos-connect/overview):** your users share *their* Kryptos data with you
  through a widget, with consent. Read only.
- **[OAuth](/docs/authentication/oauth):** your app acts for a Kryptos user inside their own account.

See [Pick your use case](/docs/intro#pick-your-use-case) for the full comparison.
