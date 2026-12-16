from typing import List


def solve(words: List[str]) -> int:
    seen = {}
    count = 0
    for w in words:
        d = ord(w[0]) - 97
        key = ''.join(chr((ord(c) - 97 - d) % 26 + 97) for c in w)
        before = seen.get(key, 0)
        count += before
        seen[key] = before + 1
    return count
