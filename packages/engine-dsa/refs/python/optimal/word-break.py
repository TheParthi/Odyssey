from typing import List


def solve(s: str, wordDict: List[str]) -> bool:
    words = set(wordDict)
    ok = [False] * (len(s) + 1)
    ok[0] = True
    for end in range(1, len(s) + 1):
        for start in range(end):
            if ok[start] and s[start:end] in words:
                ok[end] = True
                break
    return ok[len(s)]
