from typing import Any, List, Optional

def solve(s: str) -> int:
    total = 0
    for i in range(len(s)):
        freq = [0] * 26
        for j in range(i, len(s)):
            freq[ord(s[j]) - 97] += 1
            used = [f for f in freq if f > 0]
            total += max(used) - min(used)
    return total
