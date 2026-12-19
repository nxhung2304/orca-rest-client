#!/usr/bin/env bash
set -euo pipefail

readonly LEGACY_ORCA_VERSION="1.4.248"
readonly ORCA_DATA_DIR="$HOME/Library/Application Support/orca"
readonly PROJECT_ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")/.." && pwd)"
readonly LEGACY_ROOT="$PROJECT_ROOT/.orca-legacy"
readonly BACKUP_ROOT="$LEGACY_ROOT/backups"
readonly LEGACY_APP_DIR="$LEGACY_ROOT/Orca-$LEGACY_ORCA_VERSION"
readonly LEGACY_APP="$LEGACY_APP_DIR/Orca.app"
readonly RELEASE_ZIP="Orca-$LEGACY_ORCA_VERSION-arm64-mac.zip"
readonly SOCKET_FILE_PATTERN="*.sock"

fail() {
  echo "orca-legacy: $1" >&2
  exit 1
}

require_orca_closed() {
  if pgrep -f 'Orca.app/Contents/MacOS/Orca' >/dev/null; then
    fail "quit every Orca window first (Cmd+Q), then run again"
  fi
}

latest_backup_dir() {
  local latest
  latest="$(find "$BACKUP_ROOT" -mindepth 1 -maxdepth 1 -type d 2>/dev/null | sort | tail -n 1)"
  [[ -n "$latest" ]] || fail "no backup found in $BACKUP_ROOT; run: $0 backup"
  echo "$latest"
}

require_valid_backup() {
  local backup_dir="$1"
  [[ -f "$backup_dir/.updaterId" ]] || fail "backup $backup_dir looks incomplete (.updaterId missing)"
}

backup_data() {
  require_orca_closed
  [[ -d "$ORCA_DATA_DIR" ]] || fail "Orca data folder not found: $ORCA_DATA_DIR"
  local backup_dir
  backup_dir="$BACKUP_ROOT/$(date +%Y%m%d-%H%M%S)"
  mkdir -p "$backup_dir"
  rsync -a --exclude="$SOCKET_FILE_PATTERN" "$ORCA_DATA_DIR/" "$backup_dir/"
  local pending_changes
  pending_changes="$(rsync -a --exclude="$SOCKET_FILE_PATTERN" --dry-run --itemize-changes --delete "$ORCA_DATA_DIR/" "$backup_dir/")"
  [[ -z "$pending_changes" ]] || fail "backup differs from the data folder: $backup_dir"
  require_valid_backup "$backup_dir"
  echo "backup saved: $backup_dir ($(du -sh "$backup_dir" | cut -f1))"
}

install_legacy_app() {
  if [[ -d "$LEGACY_APP" ]]; then
    echo "already installed: $LEGACY_APP"
    return
  fi
  mkdir -p "$LEGACY_APP_DIR"
  gh release download "v$LEGACY_ORCA_VERSION" --repo stablyai/orca --pattern "$RELEASE_ZIP" --dir "$LEGACY_ROOT" --clobber
  ditto -x -k "$LEGACY_ROOT/$RELEASE_ZIP" "$LEGACY_APP_DIR"
  rm "$LEGACY_ROOT/$RELEASE_ZIP"
  [[ -d "$LEGACY_APP" ]] || fail "Orca.app not found after unzip in $LEGACY_APP_DIR"
  echo "installed: $LEGACY_APP"
}

open_legacy_app() {
  require_orca_closed
  local backup_dir
  backup_dir="$(latest_backup_dir)"
  require_valid_backup "$backup_dir"
  install_legacy_app
  echo "latest backup: $backup_dir"
  open -n "$LEGACY_APP"
  echo "Orca $LEGACY_ORCA_VERSION started. When done: quit it, then run: $0 restore"
}

restore_data() {
  require_orca_closed
  local backup_dir
  backup_dir="$(latest_backup_dir)"
  require_valid_backup "$backup_dir"
  rsync -a --exclude="$SOCKET_FILE_PATTERN" --delete "$backup_dir/" "$ORCA_DATA_DIR/"
  echo "restored $ORCA_DATA_DIR from $backup_dir"
}

main() {
  local command="${1:-}"
  case "$command" in
    backup) backup_data ;;
    open) open_legacy_app ;;
    restore) restore_data ;;
    *) fail "usage: $0 backup | open | restore" ;;
  esac
}

main "$@"
