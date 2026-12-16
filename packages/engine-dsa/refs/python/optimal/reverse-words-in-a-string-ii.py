from typing import List


def _reverse(a: List[str], lo: int, hi: int) -> None:
    while lo < hi:
        a[lo], a[hi] = a[hi], a[lo]
        lo += 1
        hi -= 1


def solve(s: List[str]) -> List[str]:
    n = len(s)
    _reverse(s, 0, n - 1)
    start = 0
    for end in range(n + 1):
        if end == n or s[end] == ' ':
            _reverse(s, start, end - 1)
            start = end + 1
    return s
