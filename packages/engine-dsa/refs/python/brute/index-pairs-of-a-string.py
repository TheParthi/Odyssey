from typing import Any, List, Optional

def solve(text: str, words: List[str]) -> List[List[int]]:
    pairs = []
    for w in words:
        for i in range(len(text) - len(w) + 1):
            if text[i:i + len(w)] == w:
                pairs.append([i, i + len(w) - 1])
    pairs.sort()
    return pairs
