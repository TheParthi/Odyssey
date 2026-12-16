from typing import Any, List, Optional

def solve(words: List[str], k: int) -> List[str]:
    freq = {}
    for w in words:
        freq[w] = freq.get(w, 0) + 1
    keys = sorted(freq, key=lambda w: (-freq[w], w))
    return keys[:k]
