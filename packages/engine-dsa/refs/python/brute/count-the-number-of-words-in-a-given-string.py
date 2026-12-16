from typing import List


def solve(s: str) -> int:
    words: List[str] = []
    cur = ""
    for ch in s:
        if ch == " ":
            if cur:
                words.append(cur)
            cur = ""
        else:
            cur += ch
    if cur:
        words.append(cur)
    return len(words)
