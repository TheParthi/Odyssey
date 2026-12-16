from typing import List


def solve(terms1: List[List[int]], terms2: List[List[int]]) -> List[List[int]]:
    out = []
    i = j = 0
    while i < len(terms1) and j < len(terms2):
        a, b = terms1[i], terms2[j]
        if a[1] > b[1]:
            out.append(list(a)); i += 1
        elif a[1] < b[1]:
            out.append(list(b)); j += 1
        else:
            c = a[0] + b[0]
            if c != 0:
                out.append([c, a[1]])
            i += 1; j += 1
    out.extend(list(t) for t in terms1[i:])
    out.extend(list(t) for t in terms2[j:])
    return out
