from typing import Any, List, Optional


def solve(word: str, numFriends: int) -> str:
    if numFriends == 1:
        return word
    n = len(word)
    i, j, k = 0, 1, 0
    while j + k < n:
        if word[i + k] == word[j + k]:
            k += 1
        elif word[i + k] < word[j + k]:
            i = i + k + 1
            k = 0
            if i >= j:
                j = i + 1
        else:
            j = j + k + 1
            k = 0
    return word[i:i + n - numFriends + 1]
