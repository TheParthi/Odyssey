from typing import List


def solve(ops: List[List[str]]) -> List[bool]:
    words, out = [], []
    for kind, word in ops:
        if kind == "insert":
            words.append(word)
            continue
        found = False
        for w in words:
            hit = w == word if kind == "search" else w.startswith(word)
            if hit:
                found = True
                break
        out.append(found)
    return out
