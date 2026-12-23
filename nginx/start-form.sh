#!/bin/sh
# Runs when the container starts, before nginx: starts the service behind the contact form, and starts it again
# whenever it stops. It becomes the user nginx at once, who owns the folder with the enquiries.
set -e

DIR="${ENQUIRIES_DIR:-/var/lib/enquiries}"
mkdir -p "$DIR"
chown -R nginx:nginx "$DIR"
chmod 700 "$DIR"

(
  while :; do
    FORM_USER=nginx node /srv/form/start.mjs || true
    echo "form: the service has stopped and starts again in 2 seconds"
    sleep 2
  done
) </dev/null &
