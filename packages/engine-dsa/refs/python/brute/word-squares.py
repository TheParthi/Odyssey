from typing import Any, List, Optional

def solve(words: List[str]) -> List[List[str]]:
    srt = sorted(words)
    L = len(srt[0])
    res = []
    square = []

    def place():
        if len(square) == L:
            for i in range(L):
                for j in range(i + 1, L):
                    if square[i][j] != square[j][i]:
                        return
            res.append(square[:])
            return
        for w in srt:
            square.append(w)
            place()
            square.pop()

    place()
    return res
