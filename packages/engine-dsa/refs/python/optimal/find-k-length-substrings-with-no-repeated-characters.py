def solve(s: str, k: int) -> int:
    count = {}
    left = 0
    ans = 0
    for right, r in enumerate(s):
        count[r] = count.get(r, 0) + 1
        while count.get(r, 0) > 1 or right - left + 1 > k:
            c = s[left]
            count[c] -= 1
            if count[c] == 0:
                del count[c]
            left += 1
        if right - left + 1 == k:
            ans += 1
    return ans
