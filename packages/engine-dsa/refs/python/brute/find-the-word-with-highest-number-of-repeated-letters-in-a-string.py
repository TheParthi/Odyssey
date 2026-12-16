from typing import Any, List, Optional


def solve(s: str) -> str:
    words = s.split(' ')
    best = '-1'
    best_score = 0
    for word in words:
        score = 0
        for a in range(len(word)):
            if word.index(word[a]) == a:
                count = 0
                for b in range(len(word)):
                    if word[b] == word[a]:
                        count += 1
                if count >= 2:
                    score += 1
        if score > best_score:
            best_score = score
            best = word
    return best
