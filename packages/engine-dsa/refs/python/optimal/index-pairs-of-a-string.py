from typing import List


def solve(text: str, words: List[str]) -> List[List[int]]:
    kids = [{}]
    end = [False]
    for w in words:
        node = 0
        for ch in w:
            if ch not in kids[node]:
                kids[node][ch] = len(kids)
                kids.append({})
                end.append(False)
            node = kids[node][ch]
        end[node] = True
    pairs = []
    for i in range(len(text)):
        node = 0
        for j in range(i, len(text)):
            node = kids[node].get(text[j])
            if node is None:
                break
            if end[node]:
                pairs.append([i, j])
    return pairs
