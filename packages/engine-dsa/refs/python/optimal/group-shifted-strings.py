from typing import List


def solve(strings: List[str]) -> List[List[str]]:
    groups = {}
    for s in strings:
        key = ''.join(str((ord(s[c]) - ord(s[c - 1]) + 26) % 26) + ',' for c in range(1, len(s)))
        groups.setdefault(key, []).append(s)
    return list(groups.values())
