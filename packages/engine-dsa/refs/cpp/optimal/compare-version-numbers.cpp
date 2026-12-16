int solve(string& version1, string& version2) {
    size_t i = 0, j = 0, n1 = version1.size(), n2 = version2.size();
    while (i < n1 || j < n2) {
        long long x = 0, y = 0;
        while (i < n1 && version1[i] != '.') x = x * 10 + (version1[i++] - '0');
        while (j < n2 && version2[j] != '.') y = y * 10 + (version2[j++] - '0');
        if (x != y) return x < y ? -1 : 1;
        i++;
        j++;
    }
    return 0;
}
