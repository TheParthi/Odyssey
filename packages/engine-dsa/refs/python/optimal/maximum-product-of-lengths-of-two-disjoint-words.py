from typing import List


def solve(words: List[str]) -> int:
    masks = []
    for w in words:
        m = 0
        for ch in w:
            m |= 1 << (ord(ch) - 97)
        masks.append(m)
    best = 0
    for i in range(len(words)):
        for j in range(i + 1, len(words)):
            if masks[i] & masks[j] == 0:
                best = max(best, len(words[i]) * len(words[j]))
    return best
