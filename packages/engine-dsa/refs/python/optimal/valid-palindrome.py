from typing import Any, List, Optional

def _alnum(c):
    return ('a' <= c <= 'z') or ('A' <= c <= 'Z') or ('0' <= c <= '9')

def solve(s: str) -> bool:
    lo, hi = 0, len(s) - 1
    while lo < hi:
        if not _alnum(s[lo]):
            lo += 1
        elif not _alnum(s[hi]):
            hi -= 1
        elif s[lo].lower() != s[hi].lower():
            return False
        else:
            lo += 1
            hi -= 1
    return True
