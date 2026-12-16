from typing import List


def solve(synonyms: List[List[str]], text: str) -> List[str]:
    parent = {}

    def find(w):
        while parent[w] != w:
            w = parent[w]
        return w

    for x, y in synonyms:
        parent[x] = x
        parent[y] = y
    for x, y in synonyms:
        parent[find(x)] = find(y)
    groups = {}
    for w in list(parent.keys()):
        groups.setdefault(find(w), []).append(w)
    for lst in groups.values():
        lst.sort()
    words = text.split(' ')
    res = []
    pick = []

    def build(i):
        if i == len(words):
            res.append(' '.join(pick))
            return
        options = groups[find(words[i])] if words[i] in parent else [words[i]]
        for o in options:
            pick.append(o)
            build(i + 1)
            pick.pop()

    build(0)
    res.sort()
    return res
