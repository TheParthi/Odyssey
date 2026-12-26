# The Odyssey server

This folder holds everything needed to run the part of Odyssey that keeps people's work: one
small server with three programs on it.

```
browser ──https──▶ Caddy (certificate, port 443) ──▶ API (Node, port 8080) ──▶ Postgres
                                                                    nightly copy ──▶ S3 bucket
```

- **Postgres** is the database. It holds the accounts that have signed in and their saved work.
- **The API** (`apps/api`) checks who is asking (a Firebase sign-in token, verified with Google's
  public keys, so the server holds no Firebase secret) and reads or writes that person's work.
- **Caddy** gives the API a real `https://` address and renews its certificate by itself.

All three run in Docker, started by `docker-compose.yml`. The website stays on Cloudflare Pages;
it only needs to know the API's address (see "Point the website at the server").

## What is in this folder

| File | What it is for |
|---|---|
| `aws-stack.yml` | Creates the server on AWS: the machine, its firewall, a fixed address, and a private bucket for backups. |
| `bootstrap.sh` | What a new machine does on its first boot (swap, Docker). The same lines are inside `aws-stack.yml`. |
| `Dockerfile`, `docker-compose.yml`, `Caddyfile` | The three programs. |
| `install.sh` | Installs or updates the program on the server. Keeps the database and settings. |
| `backup.sh` | Copies the database to a file, and to the bucket. Runs every night. |
| `restore.sh` | Puts a backup back. |
| `env.example` | The settings the server keeps in `/opt/odyssey/.env`. |

The program itself is packed on a developer's machine, not built on the server:

```
node scripts/make-api-bundle.mjs      →  deploy/api/out/odyssey-api.tgz
```

That one file holds the compiled API, the exact libraries the tests ran against, and the files
above. The script refuses to finish if the packed program cannot start on its own.

## Cost

One `t4g.micro`, a 12 GB disk, one fixed public address and a few megabytes in S3 come to
roughly **12.50 US dollars a month in Sydney** (`ap-southeast-2`, where the server runs: its
account allows no other region) and about 9 in Mumbai. From AWS's price list in December 2026:
the machine 0.0106 dollars an hour, the disk 0.096 a gigabyte a month, the address 0.005 an hour.

On an AWS Free plan account that is taken from the account's credits; nothing is charged to a
card. A Free plan account closes when its credits or its six months run out, whichever comes
first, so the server has to be moved before then (see "Move to another AWS account"). The
account is shared with another project, so the credits are used up by both.

The machine uses *standard* CPU credits: if it is ever very busy it slows down, it does not add
charges.

## Create the server (once)

1. Pack the program: `node scripts/make-api-bundle.mjs`.
2. Create the stack from `aws-stack.yml`, name `odyssey-api`, in the region the account allows
   (Sydney, `ap-southeast-2`, for the present account; Mumbai, `ap-south-1`, is nearer and
   cheaper where it is allowed). It asks for three things:
   - `VpcId` and `SubnetId`: the account's default network and one of its public subnets.
   - `ImageId`: the current Ubuntu 24.04 arm64 image. Its id is the value of the public
     parameter `/aws/service/canonical/ubuntu/server/24.04/stable/current/arm64/hvm/ebs-gp3/ami-id`.
     **Use that same id on every later update of the stack**: a different image makes AWS
     replace the machine with a new, empty one.
3. When the stack is ready it shows four outputs: `InstanceId`, `PublicIp`, `ApiHost`,
   `BackupBucket`.
4. Upload the bundle to `s3://<BackupBucket>/bundle/odyssey-api.tgz`.
5. Run the install on the server (through SSM Run Command, document `AWS-RunShellScript`; the
   server has no SSH port):

   ```sh
   set -eu
   test -f /opt/odyssey/.bootstrapped
   aws s3 cp s3://<BackupBucket>/bundle/odyssey-api.tgz /tmp/odyssey-api.tgz --only-show-errors
   rm -rf /opt/odyssey/next && mkdir -p /opt/odyssey/next
   tar --no-same-owner -xzf /tmp/odyssey-api.tgz -C /opt/odyssey/next
   rm -rf /opt/odyssey/previous
   if [ -d /opt/odyssey/current ]; then mv /opt/odyssey/current /opt/odyssey/previous; fi
   mv /opt/odyssey/next /opt/odyssey/current
   ADMIN_EMAILS='<who the owner is>' BACKUP_BUCKET='<BackupBucket>' sh /opt/odyssey/current/install.sh
   ```

   `ADMIN_EMAILS` says who may open the admin page. It takes sign-in addresses, or - better,
   because the address is then written nowhere on the server or in AWS's command history -
   `sha256:` followed by the SHA-256 of the lower-case address
   (`printf %s 'you@example.com' | sha256sum`). Several are separated by commas.

   The first run invents the database password and writes `/opt/odyssey/.env`. Nobody needs to
   know that password: it is only used between two programs on the same machine.
6. Check it from anywhere: `https://<ApiHost>/health` answers `{"ok":true}`. The first request
   can take a minute while Caddy gets its certificate.

## Update the program

Pack a new bundle, upload it over the old one, and run step 5 again **without** the
`ADMIN_EMAILS=` and `BACKUP_BUCKET=` part. Do not run it twice after a bad update: the second
run would put the bad program in `previous`. The database and the settings are kept. The previous
program stays in `/opt/odyssey/previous`; to go back to it:

```sh
rm -rf /opt/odyssey/current && mv /opt/odyssey/previous /opt/odyssey/current && sh /opt/odyssey/current/install.sh
```

The database is brought up to date by the program itself when it starts (`MIGRATIONS` in
`apps/api/src/db.ts`). A step, once released, is never edited: a change is a new step.

## Point the website at the server

The website calls the server only if it was built with the server's address:

1. Put `VITE_API_BASE=https://<ApiHost>` in `apps/web/.env.live.local`.
2. `npm run build:live`. The build adds that address to the page's security policy by itself
   and refuses to finish if the two disagree.
3. Deploy `apps/web/dist-live` as usual.

Without `VITE_API_BASE` the site is exactly the old one: work stays in the browser and nothing is
sent.

On the server, `ALLOWED_ORIGINS` in `/opt/odyssey/.env` lists the sites allowed to call the API.
A new site address (a custom domain) must be added there too, then `sh install.sh` again.

## Backups

- Every night at 20:15 UTC `backup.sh` writes `/opt/odyssey/backups/odyssey-<date>.sql.gz`,
  checks the file, and copies it to `s3://<BackupBucket>/backups/`. The server keeps the newest
  14; the bucket keeps 30 days.
- Its log is `/var/log/odyssey-backup.log`. A line with `FAILED` says what went wrong that night.
- By hand, any time: `sh /opt/odyssey/current/backup.sh`.
- The server also keeps a few **earlier copies** of each saved item (table `kv_history`): when
  work is overwritten or removed, the copy it replaced is kept. The admin page shows them.

## Put a backup back

```sh
sh /opt/odyssey/current/restore.sh /opt/odyssey/backups/odyssey-<date>.sql.gz --yes
```

It stops the API, saves what is there now, then replaces the database with the backup in one step
that either happens whole or not at all, and starts the API again. If the safety copy itself
cannot be made because the database is damaged, add `--without-backup`.

What people saved after that backup was made is gone from the live database, but not lost: it is
in the file the script just made, and every browser that still holds it notices that a backup was
put back and sends it again. The other side of that: work somebody **deleted** after the backup
was made returns with it. If anybody did, they have to be told to delete it again.

## Move to another AWS account

1. On the old server, stop the API first, or work saved during the move is left behind:
   `docker compose -p odyssey stop api`. Browsers keep what they cannot save. Then
   `sh /opt/odyssey/current/backup.sh`, and download the newest file from the old bucket.
2. In the new account: "Create the server" above.
3. Copy the backup file to the new server (upload it to the new bucket under `backups/`, then
   `aws s3 cp` it down) and run `restore.sh` on it.
4. The new server has a new address, so the API has a new name: rebuild and redeploy the website
   with the new `VITE_API_BASE`.
5. When the site works against the new server, delete the old stack. Its bucket and its disk are
   kept on purpose (they may hold the only copy of people's work) and must be removed by hand
   once they are no longer needed.

## Look at it

All through SSM Run Command, as root:

```sh
docker compose -p odyssey ps                       # the three programs and their health
docker compose -p odyssey logs --tail 100 api      # what the API said
cat /opt/odyssey/current/VERSION                   # which build is running
df -h / && free -m                                 # disk and memory
tail -n 20 /var/log/odyssey-backup.log             # the last backups
```

## What the server refuses

- Any request without a valid sign-in token (401), and saved work for an address that has not
  been confirmed (403).
- More than 1 MB in one saved item, 16 MB for one person, 10,000 items for one person, and
  500 MB in all: the item is answered "too large" or "full" and everything else is still saved.
- An item holding the one character the database cannot store (U+0000): answered "bad-value".
- More than 300 requests a minute from one person, or 3,000 from one address (429). A college
  or a home shares one address, which is why an address gets ten times what a person gets.
- More than 4 requests at the same moment from one person, or 32 in all (503, and the page tries
  again): each may hold megabytes, and the machine is small.
- Pages on any site not listed in `ALLOWED_ORIGINS`.
- The admin routes, for anyone whose confirmed email is not in `ADMIN_EMAILS` (403).
