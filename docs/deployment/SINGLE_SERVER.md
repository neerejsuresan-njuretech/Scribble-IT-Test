# ScribbleIT on one server

For one Ubuntu server (x86 or ARM). It was sized for 1 CPU and 6 GB of memory.
Everything is in `infrastructure/server/`.

## Install

1. Point a host name at the server (an A record), and allow TCP 80 and 443 in the provider's firewall.
2. On the server:

   ```bash
   sudo git clone -b deploy/oracle-server https://github.com/neerejsuresan-njuretech/Scribble-IT-Test /opt/scribbleit
   sudo /opt/scribbleit/infrastructure/server/setup.sh --domain app.example.com
   ```

The script installs Docker, adds swap if there is none, makes its own passwords in
`/etc/scribbleit/scribbleit.env`, builds and starts the app, sets up daily backups, and ends with a
list of PASS or FAIL. Running it again is safe and keeps the settings and the data.

Then open `https://app.example.com/#/login/admin` and create the first administrator with the setup
code from the settings file. That form works once.

## Everyday commands

| What | Command |
| --- | --- |
| Status | `sudo scribbleit ps` |
| Logs | `sudo scribbleit logs --tail 100 backend` |
| Update (it backs up first) | `cd /opt/scribbleit && sudo git pull && sudo infrastructure/server/setup.sh` |
| Change the address | `sudo infrastructure/server/setup.sh --domain new.example.com` |
| Use two addresses | `sudo infrastructure/server/setup.sh --domain first.example.com,second.example.com` |
| Back up now | `sudo infrastructure/server/backup.sh` |
| Restore | `sudo infrastructure/server/restore.sh /var/backups/scribbleit/<name>.dump` |

Backups run every day at about 20:30 UTC and are kept for 14 days in `/var/backups/scribbleit`.
They are on the same server, so copy them elsewhere if losing the whole server must not lose the data.

## Settings you may want to change

Edit `/etc/scribbleit/scribbleit.env`, then run `setup.sh` again.

- `ALLOW_OPEN_REGISTRATION=true` lets anyone create an account in the first company. Off by default.
- `ALLOW_SELF_SERVE_SIGNUP=true` lets anyone create a new company through the API. Off by default.
- `GEMINI_API_KEY` turns on the AI assistant. `TWILIO_*` turns on phone calls.

## What is saved on the server

All records are in the PostgreSQL database, and the files attached to incidents are in the `uploads`
volume. The daily backup holds both. Tickets, assets, accounts and billing have tables of their own.
Tasks, projects, the calendar, the wiki, war rooms, morning checks, service status, courses, calls,
process maps, forms, workflows, contracts, domains and invoices are in `workspace_records`: the web app
saves each change through `/api/v1/workspace/records`, and looks for other people's changes every 15
seconds. The older `/tasks`, `/projects` and `/invoices` endpoints are not used by the web app.

The browser keeps only the sign-in, until its tab is closed, and display choices such as the theme. What
an earlier version left in someone's browser moves to the server the next time they sign in there.
