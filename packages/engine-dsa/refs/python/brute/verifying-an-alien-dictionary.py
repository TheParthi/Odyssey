from typing import Any, List, Optional

def solve(words: List[str], order: str) -> bool:
    rank = {}
    for i in range(26):
        rank[order[i]] = i
    keys = ["".join(chr(97 + rank[c]) for c in w) for w in words]
    ordered = sorted(keys)
    for i in range(len(keys)):
        if keys[i] != ordered[i]:
            return False
    return True
