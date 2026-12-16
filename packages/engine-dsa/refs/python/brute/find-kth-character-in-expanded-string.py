from typing import Any, List, Optional


def solve(s: str, k: int) -> str:
    pos = 0
    run = 0
    for ch in s:
        if ch == ' ':
            if pos == k:
                return ' '
            pos += 1
            run = 0
            continue
        run += 1
        for _ in range(run):
            if pos == k:
                return ch
            pos += 1
    return ''
