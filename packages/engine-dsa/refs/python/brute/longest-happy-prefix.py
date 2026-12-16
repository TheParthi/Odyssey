from typing import List


def solve(s: str) -> str:
    for length in range(len(s) - 1, 0, -1):
        if s[:length] == s[len(s) - length:]:
            return s[:length]
    return ''
