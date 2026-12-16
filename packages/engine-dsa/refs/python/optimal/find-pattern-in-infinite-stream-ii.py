from typing import List


def solve(bits: List[int], pattern: List[int]) -> int:
    m = len(pattern)
    lps = [0] * m
    length = 0
    for k in range(1, m):
        while length > 0 and pattern[k] != pattern[length]:
            length = lps[length - 1]
        if pattern[k] == pattern[length]:
            length += 1
        lps[k] = length
    matched = index = pos = 0
    n = len(bits)
    while True:
        bit = bits[pos % n]
        pos += 1
        index += 1
        while matched > 0 and bit != pattern[matched]:
            matched = lps[matched - 1]
        if bit == pattern[matched]:
            matched += 1
        if matched == m:
            return index - m
