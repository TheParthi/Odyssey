from typing import List, Optional


def solve(ops: List[List[str]]) -> List[Optional[int]]:
    kids = [{}]
    pas = [0]
    end = [0]

    def find(w):
        node = 0
        for ch in w:
            if ch not in kids[node]:
                return -1
            node = kids[node][ch]
        return node

    out = []
    for op, w in ops:
        if op == 'insert':
            node = 0
            for ch in w:
                if ch not in kids[node]:
                    kids[node][ch] = len(kids)
                    kids.append({})
                    pas.append(0)
                    end.append(0)
                node = kids[node][ch]
                pas[node] += 1
            end[node] += 1
            out.append(None)
        elif op == 'erase':
            node = 0
            for ch in w:
                node = kids[node][ch]
                pas[node] -= 1
            end[node] -= 1
            out.append(None)
        else:
            node = find(w)
            out.append(0 if node == -1 else (end[node] if op == 'countWordsEqualTo' else pas[node]))
    return out
