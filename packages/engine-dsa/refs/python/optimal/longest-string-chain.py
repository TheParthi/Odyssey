from typing import List


def solve(words: List[str]) -> int:
    best = {}
    ans = 0
    for word in sorted(words, key=len):
        length = 1
        for k in range(len(word)):
            prev = word[:k] + word[k + 1:]
            if prev in best:
                length = max(length, best[prev] + 1)
        best[word] = length
        ans = max(ans, length)
    return ans
