from typing import List


def solve(bits: List[int], pattern: List[int]) -> int:
    m = len(pattern)
    full = (1 << m) - 1
    want = 0
    for b in pattern:
        want = want * 2 + b
    recent = 0
    index = 0
    pos = 0
    n = len(bits)
    while True:
        bit = bits[pos % n]
        pos += 1
        recent = (recent * 2 + bit) & full
        index += 1
        if index >= m and recent == want:
            return index - m
