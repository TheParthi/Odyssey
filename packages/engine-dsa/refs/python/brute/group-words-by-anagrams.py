from typing import Any, List, Optional


def solve(strs: List[str]) -> List[List[str]]:
    used = [False] * len(strs)
    result = []
    for i in range(len(strs)):
        if used[i]:
            continue
        key = ''.join(sorted(strs[i]))
        group = [strs[i]]
        used[i] = True
        for j in range(i + 1, len(strs)):
            if not used[j] and ''.join(sorted(strs[j])) == key:
                group.append(strs[j])
                used[j] = True
        result.append(group)
    return result
