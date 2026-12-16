def solve(s: str, k: int) -> str:
    cnt = [0] * 26
    last = [None] * 26
    for ch in s:
        cnt[ord(ch) - 97] += 1
    out = []
    for pos in range(len(s)):
        pick = -1
        for c in range(26):
            if cnt[c] > 0 and (last[c] is None or pos - last[c] >= k) and (pick == -1 or cnt[c] > cnt[pick]):
                pick = c
        if pick == -1:
            return ''
        out.append(chr(97 + pick))
        cnt[pick] -= 1
        last[pick] = pos
    return ''.join(out)
