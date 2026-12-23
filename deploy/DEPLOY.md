# DigiSquares website — direct OVH deployment

GitHub stores source and tags only (owner ruling 2026-10-17): nothing runs there, so nothing on GitHub validates, publishes an image, creates a release or deploys this site. Validate locally on the exact candidate (`npm ci --ignore-scripts && npm run build && test -f dist/index.html && npm ci --prefix form --ignore-scripts && npm test`). Production deployment is an operator action on the OVH host.

## Live contract

| Item | Required value |
|---|---|
| operator | `ubuntu` (run the script without `sudo`) |
| clean Git checkout | `/opt/digisquares-web/site` |
| external Compose file | `/opt/digisquares-web/docker-compose.yml` |
| Compose service | `web` |
| stable Compose image | `worksquares/nextweb:ovh` |
| only published port | `127.0.0.1:4200:80/tcp` |
| direct health | `http://127.0.0.1:4200/` (HTTP 200) |
| token-free origin | `git@github.com:worksquares/nextweb.git` |
| read-only deploy key | `/home/ubuntu/.ssh/worksquares-deploy/nextweb.ed25519` |
| evidence | `/opt/digisquares-web/deploy-evidence/` |

## Approval blocker and one-time credential cutover

**External blocker:** a WorkSquares GitHub repository owner must confirm that organisation policy permits repository deploy keys and add this server's public key to the `nextweb` repository with **Allow write access disabled**. This cannot be solved in application code. Until the policy approval, GitHub registration, private-key installation, and host-key verification are complete, deployment is blocked. Do not fall back to a PAT or credential-bearing HTTPS URL.

The private key must be owned by `ubuntu` with mode `400` or `600`; GitHub's verified host key must already be in `/home/ubuntu/.ssh/known_hosts`. The retired workflow placed a PAT-bearing URL in the server checkout. Remove it before the first run and rotate that PAT in GitHub:

```bash
git -C /opt/digisquares-web/site remote set-url origin git@github.com:worksquares/nextweb.git
git -C /opt/digisquares-web/site remote get-url origin
git -C /opt/digisquares-web/site \
  -c core.sshCommand="ssh -i /home/ubuntu/.ssh/worksquares-deploy/nextweb.ed25519 -o IdentitiesOnly=yes -o BatchMode=yes -o StrictHostKeyChecking=yes" \
  fetch --prune origin
```

The Azure Static Web Apps token is removed from the current tree, but it remains in Git history and must be rotated in Azure.

## One-time external Compose cutover

While the current `web` container is still running and healthy, edit `/opt/digisquares-web/docker-compose.yml` so the rendered service uses the stable image and no build context:

`deploy/docker-compose.yml` in this repository is that file as it should be: the image, the one port, `form.env` with the mail settings (`deploy/form.env.example` shows their names) and `./enquiries`, the folder the contact form's enquiries are kept in.

Remove the service's `build:` setting. Do **not** restart the service merely to make this file change: the first script run captures and tags the currently running immutable image before it builds a candidate, which supports the existing unlabelled first-cutover image. Other service settings may remain, but rendered Compose must contain exactly this image and port mapping.

Review without mutating the service:

```bash
sudo docker compose -f /opt/digisquares-web/docker-compose.yml config --format json
curl -fsS -o /dev/null http://127.0.0.1:4200/
```

## Deploy an exact release

```bash
# latest reviewed main commit
bash /opt/digisquares-web/site/deploy/deploy-ovh.sh origin/main

# exact release tag or full commit SHA
bash /opt/digisquares-web/site/deploy/deploy-ovh.sh v1.2.3
bash /opt/digisquares-web/site/deploy/deploy-ovh.sh <40-character-sha>
```

The script takes the estate-wide deployment lock; rejects a dirty checkout, unexpected origin, repository-local secrets, and an unsafe rendered Compose contract; fetches through the dedicated read-only key; and resolves the requested ref to a full commit SHA. It creates a temporary `git archive` of that SHA, records the archive SHA256, and builds `worksquares/nextweb:sha-<SHA>` directly from that archive. It never builds from or resets the mutable checkout.

Before candidate build, it captures the running container's immutable image ID and tags that exact image as `worksquares/nextweb:rollback-<RUN_ID>`. Cutover retags the candidate as `worksquares/nextweb:ovh` and recreates only `web` with `--no-build --pull never`. Success requires HTTP 200 and the exact candidate image ID. Any command failure, `INT`, or `TERM` after mutation and before durable evidence automatically retags and restarts the exact captured image, verifies its image ID and health, and leaves the requested deployment failed.

## What the server needs besides the image

| What | Where | Note |
|---|---|---|
| Mail settings | `/opt/digisquares-web/form.env`, mode `600`, owned by root | `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_TLS_NAME` (only if the certificate has another name), `MAIL_FROM`, `MAIL_TO`. Names and notes: `deploy/form.env.example`. The file must exist, even empty, or Compose does not start the service. Without `SMTP_HOST` and `MAIL_TO` the enquiries are kept and go out later |
| The enquiries' folder | `/opt/digisquares-web/enquiries` → `/var/lib/enquiries` | Outside the container, in the backup. It holds names and addresses: readable by root and the service only |
| Port in | `127.0.0.1:4200` → `80` | The only one. The form's service listens on `127.0.0.1:3000` inside the container and is not published |
| Way out | to the mail server, `host.docker.internal:587` | Set as `extra_hosts` in the Compose file; the firewall has to let the container's network reach it |
| The proxy in front | ends TLS, hands on `Host`, and sets `X-Real-IP` or `X-Forwarded-For` | Without one of the two, all visitors share one limit for the form. It must let `Range` requests through and must not hold back large answers: the films are up to 5.5 MB |
| Room | about 70 MB more than before, in the image | The films of the cloth |

Nothing else: no database, no key in the image, no address outside that a page asks for. The security rules are in `nginx/headers.conf`; `media-src` allows `blob:` because the page strings the loops of a film together itself.

**The legal pages.** The five texts in `src/legal` are word for word those that were live on digisquares.com on 23 December 2026, at the same addresses with the same capitals. `legal-drafts/` holds the newer drafts; they are not built. To change a text, replace the file in `src/legal` and build again: a text with an open mark (`<mark>`) stops the build.

**After the first start**, look at one page with a film and at the form:

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4200/legal/Terms/                     # 200, and so the other four
curl -fsSI http://127.0.0.1:4200/ | grep -i content-security-policy                               # media-src 'self' blob:
film=$(curl -fsS http://127.0.0.1:4200/ | grep -o '/_astro/home-wide-h264[^"&]*mp4' | head -1)
curl -fsS -o /dev/null -r 0-99 -w '%{http_code} %{content_type}\n' "http://127.0.0.1:4200$film"   # 206 video/mp4
```

## The contact form

The image holds a small service behind `/api/contact` (`form/`). It writes every enquiry to `enquiries/enquiries.jsonl` before it answers, sends it by email, and tries again until the mail server has taken it; `enquiries/sent.jsonl` lists the numbers of those that went out. Without mail settings it keeps them and sends them after the next start that has some. The folder belongs in the backup.

```bash
sudo docker logs --tail 20 digisquares-web | grep '^form:'
sudo docker exec digisquares-web wget -q -O - http://127.0.0.1:3000/health   # {"ok":true,"sends":true,"waiting":0}
```

## The old addresses

`nginx/old-addresses.map` says where each address of the old site leads. To ask a running container for all of them, from a checkout with its history:

```bash
node scripts/check-old-addresses.mjs http://127.0.0.1:4200
```

## Verify

```bash
curl -fsS -o /dev/null -w '%{http_code}\n' http://127.0.0.1:4200/  # 200
container="$(sudo docker compose -f /opt/digisquares-web/docker-compose.yml ps -q web)"
sudo docker inspect --format '{{.Image}}' "$container"
sudo docker inspect --format '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$container"
ls -lt /opt/digisquares-web/deploy-evidence | head
```

Retain the printed rollback image tag and evidence under the server's release-retention policy. Do not use `git reset`, `docker compose build`, or an ad-hoc clone as a deployment substitute; those paths bypass the archived-source, immutable rollback, health, and evidence checks.
