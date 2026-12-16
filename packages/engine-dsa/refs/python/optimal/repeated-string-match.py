def _find(t, p):
    m = len(p)
    pi = [0] * m
    for i in range(1, m):
        k = pi[i - 1]
        while k > 0 and p[i] != p[k]:
            k = pi[k - 1]
        if p[i] == p[k]:
            k += 1
        pi[i] = k
    k = 0
    for c in t:
        while k > 0 and c != p[k]:
            k = pi[k - 1]
        if c == p[k]:
            k += 1
        if k == m:
            return True
    return False


def solve(a: str, b: str) -> int:
    copies = -(-len(b) // len(a))
    if _find(a * copies, b):
        return copies
    if _find(a * (copies + 1), b):
        return copies + 1
    return -1
