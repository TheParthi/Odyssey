def solve(word: str) -> bool:
    cnt = [0] * 26
    for ch in word:
        cnt[ord(ch) - 97] += 1
    for c in range(26):
        if cnt[c] == 0:
            continue
        cnt[c] -= 1
        left = [x for x in cnt if x > 0]
        if all(x == left[0] for x in left):
            return True
        cnt[c] += 1
    return False
