from typing import Any, List, Optional


def solve(str: str) -> str:
    letters = 'abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ'
    out = ''
    for ch in str:
        if ch in letters:
            out += ch
    return out
