from typing import Any, List, Optional


def solve(strings: List[str]) -> List[List[str]]:
    used = [False] * len(strings)
    groups = []
    for i, a in enumerate(strings):
        if used[i]:
            continue
        group = [a]
        used[i] = True
        for j in range(i + 1, len(strings)):
            b = strings[j]
            if used[j] or len(b) != len(a):
                continue
            shift = (ord(b[0]) - ord(a[0])) % 26
            match = True
            for c in range(1, len(a)):
                if (ord(a[c]) - 97 + shift) % 26 != ord(b[c]) - 97:
                    match = False
                    break
            if match:
                group.append(b)
                used[j] = True
        groups.append(group)
    return groups
