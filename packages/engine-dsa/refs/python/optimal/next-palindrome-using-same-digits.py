def solve(num: str) -> str:
    n = len(num)
    h = n // 2
    a = list(num[:h])
    i = h - 2
    while i >= 0 and a[i] >= a[i + 1]:
        i -= 1
    if i < 0:
        return ''
    j = h - 1
    while a[j] <= a[i]:
        j -= 1
    a[i], a[j] = a[j], a[i]
    a[i + 1:] = reversed(a[i + 1:])
    left = ''.join(a)
    mid = num[h] if n % 2 == 1 else ''
    return left + mid + left[::-1]
