from typing import List


def solve(bits: List[int], pattern: List[int]) -> int:
    m = len(pattern)
    n = len(bits)
    seen: List[int] = []
    pos = 0
    while True:
        seen.append(bits[pos % n])
        pos += 1
        start = len(seen) - m
        if start < 0:
            continue
        k = 0
        while k < m and seen[start + k] == pattern[k]:
            k += 1
        if k == m:
            return start
