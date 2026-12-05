#!/usr/bin/env bash
# Upload the site to InfinityFree over FTP (phase 6).
#
# Credentials never go into this repository or into the command line:
# they are read by curl from a netrc file in the git-ignored .tmp/ folder,
# written by the student by hand:
#
#   machine ftpupload.net login if0_XXXXXXXX password <FTP password>
#
# Usage (repository root):
#   bash tools/deploy_ftp.sh list      # show what is in htdocs
#   bash tools/deploy_ftp.sh upload    # upload the committed site files
#   bash tools/deploy_ftp.sh rm NAME   # delete one file in htdocs (default page)
#
# Only committed files are uploaded (git archive of HEAD): *.html, .htaccess,
# css/, js/, i18n/, assets/. Never docs/, tools/, .git/, .tmp/, *.md.
set -euo pipefail

HOST="${FTP_HOST:-ftpupload.net}"
NETRC="${FTP_NETRC:-.tmp/ftp.netrc}"
REMOTE="htdocs"
[ -f "$NETRC" ] || { echo "missing $NETRC (see the header of this script)"; exit 1; }
# TLS for the login (control channel) only: with TLS on the data channel the
# Windows curl (schannel) ends every upload with "451"; the files are public.
CURL=(curl -sS --netrc-file "$NETRC" --ftp-ssl-control --ftp-pasv --connect-timeout 20 --retry 2)

case "${1:-}" in
  list)
    "${CURL[@]}" --list-only "ftp://$HOST/$REMOTE/${2:-}"
    ;;
  rm)
    [ -n "${2:-}" ] || { echo "name?"; exit 1; }
    "${CURL[@]}" -Q "DELE $REMOTE/$2" "ftp://$HOST/" -o /dev/null
    echo "deleted $REMOTE/$2"
    ;;
  upload)
    out=".tmp/deploy"
    rm -rf "$out" && mkdir -p "$out"
    git archive HEAD -- '*.html' .htaccess css js i18n assets | tar -x -C "$out"
    n=0
    while IFS= read -r f; do
      rel="${f#"$out"/}"
      "${CURL[@]}" --ftp-create-dirs -T "$f" "ftp://$HOST/$REMOTE/$rel"
      n=$((n + 1))
      echo "  up $rel"
    done < <(find "$out" -type f | sort)
    echo "uploaded $n files from commit $(git rev-parse --short HEAD)"
    ;;
  *)
    sed -n '2,17p' "$0"
    ;;
esac
