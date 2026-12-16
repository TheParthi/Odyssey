from typing import Any, List, Optional

def solve(words: List[str], order: str) -> bool:
    rank = [0] * 26
    for i in range(26):
        rank[ord(order[i]) - 97] = i
    for w in range(len(words) - 1):
        a, b = words[w], words[w + 1]
        j = 0
        while j < len(a) and j < len(b) and a[j] == b[j]:
            j += 1
        if j == len(a):
            continue
        if j == len(b):
            return False
        if rank[ord(a[j]) - 97] > rank[ord(b[j]) - 97]:
            return False
    return True
