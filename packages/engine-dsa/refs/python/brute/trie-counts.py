from typing import List


def solve(ops: List[List[str]]) -> List[int]:
    words: List[str] = []
    out: List[int] = []
    for op in ops:
        kind, word = op[0], op[1]
        if kind == 'insert':
            words.append(word)
            continue
        if kind == 'erase':
            if word in words:
                words.remove(word)
            continue
        count = 0
        for w in words:
            if (w == word) if kind == 'count' else w.startswith(word):
                count += 1
        out.append(count)
    return out
