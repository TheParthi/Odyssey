def solve(s: str) -> int:
    nums, ops = [], []
    rank = {"+": 1, "-": 1, "*": 2, "/": 2}

    def reduce():
        b = nums.pop()
        a = nums.pop()
        op = ops.pop()
        if op == "+":
            nums.append(a + b)
        elif op == "-":
            nums.append(a - b)
        elif op == "*":
            nums.append(a * b)
        else:
            q = abs(a) // abs(b)
            nums.append(q if (a >= 0) == (b >= 0) else -q)

    i, n = 0, len(s)
    while i < n:
        ch = s[i]
        if ch.isdigit():
            v = 0
            while i < n and s[i].isdigit():
                v = v * 10 + int(s[i])
                i += 1
            nums.append(v)
            continue
        if ch == "(":
            ops.append(ch)
        elif ch == ")":
            while ops[-1] != "(":
                reduce()
            ops.pop()
        elif ch in rank:
            while ops and ops[-1] != "(" and rank[ops[-1]] >= rank[ch]:
                reduce()
            ops.append(ch)
        i += 1
    while ops:
        reduce()
    return nums[0]
