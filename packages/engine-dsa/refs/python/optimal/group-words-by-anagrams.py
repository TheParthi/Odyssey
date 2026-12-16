from typing import List


def solve(strs: List[str]) -> List[List[str]]:
    groups = {}
    for s in strs:
        counts = [0] * 26
        for ch in s:
            counts[ord(ch) - 97] += 1
        key = ''.join(chr(97 + c) + str(counts[c]) for c in range(26) if counts[c] > 0)
        groups.setdefault(key, []).append(s)
    return list(groups.values())
