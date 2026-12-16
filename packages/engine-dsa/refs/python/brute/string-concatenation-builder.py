def solve(str1: str, str2: str) -> str:
    out = []
    for i in range(len(str1)):
        out.append(str1[i])
    for j in range(len(str2)):
        out.append(str2[j])
    return "".join(out)
