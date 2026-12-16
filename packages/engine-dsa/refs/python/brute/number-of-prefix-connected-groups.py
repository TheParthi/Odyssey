from typing import List


def solve(words: List[str], k: int) -> int:
    n = len(words)
    groups = 0
    for i in range(n):
        if len(words[i]) < k:
            continue
        pre = words[i][:k]
        seen_before = False
        later = 0
        for j in range(n):
            if j == i or len(words[j]) < k or words[j][:k] != pre:
                continue
            if j < i:
                seen_before = True
            else:
                later += 1
        if not seen_before and later > 0:
            groups += 1
    return groups
