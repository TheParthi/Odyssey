from typing import List


def solve(words: List[str]) -> int:
    best = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            shared = False
            for ch in words[i]:
                if ch in words[j]:
                    shared = True
            p = len(words[i]) * len(words[j])
            if not shared and p > best:
                best = p
    return best
