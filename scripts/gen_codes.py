#!/usr/bin/env python3
"""
Offline signed activation code generator & verifier for 《恐龙世界识字游戏》.

Format: DINO-BBBB-PPPP-SSSS
  - Prefix:  DINO
  - Batch:   4 chars from ALPHABET (default: V26A)
  - Payload: 4 cryptographically random chars from ALPHABET
  - Sig:     4 chars derived from SHA-256(SECRET_SALT + ":" + batch + "-" + payload)

Matches src/services/license.ts 100%. Uses Python 3 stdlib only.
"""

from __future__ import annotations

import argparse
import csv
import hashlib
import re
import secrets
import sys
from pathlib import Path

ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789"
PREFIX = "DINO"
SECRET_SALT = "DINO-LITERACY-WORLD-2026-V1"
ALPHABET_SET = set(ALPHABET)


def compute_signature(batch: str, payload: str) -> str:
    msg = f"{SECRET_SALT}:{batch}-{payload}".encode("utf-8")
    digest = hashlib.sha256(msg).digest()
    return "".join(ALPHABET[digest[i] % 32] for i in range(4))


def normalize_code(raw: str) -> str:
    compact = re.sub(r"[\s\-–—－_]+", "", (raw or "").strip().upper())
    if len(compact) == 16:
        return f"{compact[0:4]}-{compact[4:8]}-{compact[8:12]}-{compact[12:16]}"
    return compact


def validate_batch(batch: str) -> str:
    cleaned = batch.strip().upper()
    if len(cleaned) != 4 or any(ch not in ALPHABET_SET for ch in cleaned):
        raise ValueError(
            f"Invalid --batch '{batch}': must be exactly 4 chars from {ALPHABET} (no 0/O/1/I)."
        )
    return cleaned


def generate_code(batch: str) -> str:
    payload = "".join(secrets.choice(ALPHABET) for _ in range(4))
    sig = compute_signature(batch, payload)
    return f"{PREFIX}-{batch}-{payload}-{sig}"


def verify_code(raw: str) -> tuple[bool, str, str]:
    normalized = normalize_code(raw)
    parts = normalized.split("-")
    if len(parts) != 4 or any(len(p) != 4 for p in parts):
        return False, normalized, "Invalid length/format (expected DINO-XXXX-XXXX-XXXX)"
    prefix, batch, payload, sig = parts
    if prefix != PREFIX:
        return False, normalized, f"Invalid prefix '{prefix}' (expected {PREFIX})"
    if any(ch not in ALPHABET_SET for ch in f"{batch}{payload}{sig}"):
        return False, normalized, "Contains invalid characters (0/O/1/I are excluded)"
    expected = compute_signature(batch, payload)
    if sig != expected:
        return False, normalized, "Signature mismatch"
    return True, normalized, f"Valid (batch={batch})"


def main(argv: list[str] | None = None) -> int:
    parser = argparse.ArgumentParser(
        description="Generate or verify offline activation codes for 《恐龙世界识字游戏》."
    )
    parser.add_argument(
        "--count",
        type=int,
        default=10,
        help="Number of unique activation codes to generate (default: 10)",
    )
    parser.add_argument(
        "--batch",
        type=str,
        default="V26A",
        help="4-char batch tag from Crockford Base32 alphabet without 0/O/1/I (default: V26A)",
    )
    parser.add_argument(
        "--out",
        type=str,
        default=None,
        help="Optional output CSV path (columns: code,batch)",
    )
    parser.add_argument(
        "--verify",
        type=str,
        default=None,
        help="Verify a single activation code and exit 0 if valid, 1 if invalid",
    )

    args = parser.parse_args(argv)

    if args.verify is not None:
        ok, normalized, detail = verify_code(args.verify)
        if ok:
            print(f"VALID: {normalized} ({detail})")
            return 0
        print(f"INVALID: {normalized or args.verify} ({detail})", file=sys.stderr)
        return 1

    if args.count < 1:
        print("Error: --count must be >= 1", file=sys.stderr)
        return 2

    try:
        batch = validate_batch(args.batch)
    except ValueError as exc:
        print(f"Error: {exc}", file=sys.stderr)
        return 2

    codes: list[str] = []
    seen: set[str] = set()
    max_attempts = args.count * 20
    attempts = 0
    while len(codes) < args.count:
        attempts += 1
        if attempts > max_attempts:
            print("Error: unable to generate enough unique codes", file=sys.stderr)
            return 1
        code = generate_code(batch)
        if code not in seen:
            seen.add(code)
            codes.append(code)

    for code in codes:
        print(code)

    if args.out:
        out_path = Path(args.out)
        out_path.parent.mkdir(parents=True, exist_ok=True)
        with out_path.open("w", encoding="utf-8", newline="") as fh:
            writer = csv.writer(fh)
            writer.writerow(["code", "batch"])
            for code in codes:
                writer.writerow([code, batch])
        print(f"# Saved {len(codes)} codes to {out_path}", file=sys.stderr)

    return 0


if __name__ == "__main__":
    raise SystemExit(main())
