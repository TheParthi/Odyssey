from typing import List


def solve(bits: List[int], pattern: List[int]) -> int:
    m = len(pattern)
    n = len(bits)
    last: List[int] = []
    index = 0
    pos = 0
    while True:
        last.append(bits[pos % n])
        pos += 1
        index += 1
        if len(last) > m:
            last.pop(0)
        if len(last) < m:
            continue
        k = 0
        while k < m and last[k] == pattern[k]:
            k += 1
        if k == m:
            return index - m
