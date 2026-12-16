from typing import List


def solve(dict: List[str]) -> bool:
    m = len(dict[0])
    hashes = []
    for w in dict:
        h = 0
        for ch in w:
            h = h * 27 + (ord(ch) - 96)
        hashes.append(h)
    pow_ = 1
    for j in range(m - 1, -1, -1):
        seen = set()
        for k, w in enumerate(dict):
            masked = hashes[k] - (ord(w[j]) - 96) * pow_
            if masked in seen:
                return True
            seen.add(masked)
        pow_ *= 27
    return False
