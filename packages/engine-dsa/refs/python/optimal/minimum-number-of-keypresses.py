def solve(s: str) -> int:
    cnt = [0] * 26
    for ch in s:
        cnt[ord(ch) - 97] += 1
    cnt.sort(reverse=True)
    total = 0
    for i in range(26):
        if cnt[i] == 0:
            break
        total += cnt[i] * (i // 9 + 1)
    return total
