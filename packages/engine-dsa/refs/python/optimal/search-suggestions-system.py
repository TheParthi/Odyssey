from typing import List


def solve(products: List[str], searchWord: str) -> List[List[str]]:
    kids = [{}]
    top = [[]]
    for w in sorted(products):
        node = 0
        for ch in w:
            if ch not in kids[node]:
                kids[node][ch] = len(kids)
                kids.append({})
                top.append([])
            node = kids[node][ch]
            if len(top[node]) < 3:
                top[node].append(w)
    out = []
    node = 0
    for ch in searchWord:
        if node != -1 and ch in kids[node]:
            node = kids[node][ch]
        else:
            node = -1
        out.append([] if node == -1 else top[node][:])
    return out
