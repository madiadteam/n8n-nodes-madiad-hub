# n8n-nodes-madiad-hub

An [n8n](https://n8n.io) community node for [MADIAD Hub](https://hub.madiad.com), a publishing API by [MADIAD](https://madiad.com/en/capabilities). Connect a brand's social accounts to a Hub profile, then publish text, photos or video to them from a workflow with one node.

The node talks to `api.madiad.com` and to nothing else.

[Installation](#installation) · [Credentials](#credentials) · [Operations](#operations) · [Platforms](#platforms) · [Usage](#usage) · [Limits](#what-it-does-not-do) · [Resources](#resources)

## Installation

Follow n8n's [community node installation guide](https://docs.n8n.io/integrations/community-nodes/installation/) and install the package `n8n-nodes-madiad-hub`.

On self-hosted n8n you can also install it from **Settings → Community nodes → Install**.

## Credentials

You need a MADIAD Hub account and an API key.

1. Sign in at [hub.madiad.com](https://hub.madiad.com) and open **API Keys**.
2. Create a key. It is shown once — copy it immediately.
3. In n8n, create a **MADIAD Hub API** credential and paste the key.
4. Press **Test**. The node calls `GET /v1/profiles`, which reads nothing but your own account and uses no publishing quota, so a green result means the key works and nothing was published.

Create a **separate key per workflow** so a leaked key can be revoked without breaking anything else.

## Operations

### Post

| Operation | What it does |
| --- | --- |
| **Publish Text** | Publishes a text-only post to every selected platform |
| **Publish Photo** | Publishes one or more images from public HTTPS links (several links become a carousel) |
| **Publish Video** | Publishes a video from a public HTTPS link |
| **Get Status** | Reads the outcome of a post, per platform, by request ID or job ID |
| **Retry** | Re-sends only the platforms a post failed on, reusing the media already stored |
| **Unpublish** | Deletes a live post from Facebook, Google Business, LinkedIn, Pinterest, X or YouTube. On X and LinkedIn the output reads `removal: "unverified"`: check that the post is gone |

Options that only apply to one platform appear only once that platform is selected, so the form stays short and the required ones are visible when they matter.

**Options** available on the publish operations:

- **Scheduled At** / **Timezone** — publish at a future time instead of immediately.
- **Add to Queue** — publish at the profile's next free queue slot.
- **Idempotency Key** — makes a retry safe. The same key with the same content returns the stored result instead of publishing twice; the same key with different content is refused with 409. Use a value that is unique per intended post and constant across retries of that post — never a row number or `$itemIndex`, both of which get reused, and a later post under a used key is refused.
- **Facebook Page ID** — for a post published immediately on an account with more than one Page. Leave it empty when a Page is pinned to the profile. Scheduled or queued posts do not carry it: pin the Page in the Hub for those.
- **Subreddit** / **Reddit Title** — required when posting to Reddit.
- **Pinterest Board ID** — required when posting to Pinterest.

### Profile

| Operation | What it does |
| --- | --- |
| **Get Many** | Returns the brand profiles on the account (`profile_id` and `friendly_name`) |

### Usage

| Operation | What it does |
| --- | --- |
| **Get** | Returns the plan, the current billing period, and how much of each allowance is left |

## Platforms

| Post type | Platforms |
| --- | --- |
| Text | Bluesky, DEV.to, Discord, Facebook, Google Business Profile, Hashnode, Lemmy, LinkedIn, Listmonk, Mastodon, Nostr, Reddit, Slack, Telegram, Threads, Whop, WordPress, X |
| Photo | Bluesky, Discord, Facebook, Google Business Profile, Instagram, Lemmy, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X |
| Video | Bluesky, Discord, Facebook, Google Business Profile, Instagram, LinkedIn, Mastodon, Pinterest, Reddit, Telegram, Threads, TikTok, WordPress, X, YouTube |

## Usage

### Publish a post

1. Add the **MADIAD Hub** node, choose **Resource → Post** and an operation.
2. Pick a **Profile** from the dropdown — it is filled from your own account, so there is no ID to copy by hand.
3. Select the **Platforms**, write the **Caption**, and add a media URL for photo or video posts.

### Handle the response

A publish call answers either with the outcome, a `results` object keyed by platform, or with `status: "processing"` and a `request_id` to check later.

A post can also partially succeed, so branch on the per-platform `success` field rather than on the top-level status alone:

```json
{
  "status": "partial",
  "results": {
    "facebook": { "success": true, "url": "https://facebook.com/12345/posts/67890" },
    "x": { "success": false, "error": "Upload rejected by the platform" }
  },
  "failed_platforms": ["x"]
}
```

A channel can also keep a post as a draft (most often TikTok): its result has `success: true` and `draft: true`, with no URL, and the post is not live until the account owner publishes it in the app. Do not retry it.

To wait for an asynchronous post, add a **Wait** node followed by **Post → Get Status** with the `request_id`, and loop while the status is `processing` or `unknown`. A post can also end as `completed`, `partial`, `failed`, `draft` or `canceled`; a post set for a later time reads `scheduled` until it runs. For high-volume workflows, register a webhook in your dashboard instead of polling.

### Handle errors

The node throws on any non-2xx answer, carrying the API's own error code and message. Set the node's **On Error** to *Continue (using error output)* to route failures instead of aborting the run.

Not every failure is worth retrying:

| Status | Meaning | What the workflow should do |
| --- | --- | --- |
| `400` | The content or the request is wrong (a missing field, a bad URL) | Stop — retrying the same item cannot succeed |
| `400` or `409 platform_not_connected` | The profile has no account connected for that platform | Alert a human |
| `409 idempotency_in_progress` | An earlier attempt with the same key is still running | Wait a few seconds, retry with the **same** key |
| `409 page_not_pinned` | A scheduled or queued Facebook post named a Page, the profile has several and none is pinned | Pin the Page in the Hub, then send again |
| `429 rate_limited` | Too many calls in a short window | Back off for `Retry-After` seconds |
| `429 quota_exceeded` | The plan's allowance is used up | Stop and check **Usage → Get** |
| `502 upstream_timeout` | The answer was lost; the post may have gone out | Do not resend blind: check **Get Status** with the `request_id` |
| Other `5xx` | A backend failure | Retry with backoff, always with an **Idempotency Key** |

### Example workflow

A content calendar in Google Sheets, published automatically:

1. **Schedule Trigger** (every 15 minutes) → **Google Sheets**: get rows where `status = ready`.
2. **MADIAD Hub** → *Post: Publish Photo* — profile from the dropdown, platforms and caption from the row, **Idempotency Key** set to a UUID stored on the row.
3. **IF** on the response → after waiting for the final status, update the row to `published` only when every platform succeeded and none returned `draft: true`; otherwise send an alert.

## What it does not do

- It does not connect social accounts: do that in the Hub, which emails you when one has to be connected again
- It does not upload binary data from a workflow: photos and video must be public HTTPS links
- It has one **Caption** for all selected platforms, with no separate per-platform text. A platform may cut a long caption: check the `truncated` list in the response
- It has no trigger node, and no operations for comments, messages or analytics
- It cannot delete a post on every platform: **Unpublish** covers only those listed under [Operations](#operations)

## Compatibility

Requires Node.js 20.15 or later. The package has no runtime dependencies.

## Resources

- [MADIAD Hub documentation](https://docs.madiad.com)
- [API authentication](https://docs.madiad.com/authentication)
- [Using MADIAD Hub from n8n](https://docs.madiad.com/integrations/n8n)
- [n8n community nodes documentation](https://docs.n8n.io/integrations/#community-nodes)

## Contributing

You can send a change: read [CONTRIBUTING.md](CONTRIBUTING.md) first.

## License

[MIT](LICENSE.md)
