from typing import List


def solve(words: List[str]) -> str:
    root = {}
    END = '$end'
    for w in words:
        node = root
        for ch in w:
            node = node.setdefault(ch, {})
        node[END] = True
    best = ''
    for w in words:
        node = root
        ok = True
        for ch in w:
            node = node[ch]
            if END not in node:
                ok = False
                break
        if not ok:
            continue
        if len(w) > len(best) or (len(w) == len(best) and w < best):
            best = w
    return 'None' if best == '' else best
