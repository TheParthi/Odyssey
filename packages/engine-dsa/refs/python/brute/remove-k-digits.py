from typing import Any, List, Optional

def solve(num: str, k: int) -> str:
    n = len(num)
    best = None
    for mask in range(1 << n):
        if bin(mask).count('1') != n - k:
            continue
        kept = ''.join(num[i] for i in range(n) if mask & (1 << i))
        if best is None or kept < best:
            best = kept
    trimmed = (best or '').lstrip('0')
    return '0' if trimmed == '' else trimmed
