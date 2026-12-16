int solve(string& source, string& target) {
    int m = source.size(), n = target.size(), pieces = 0, j = 0;
    while (j < n) {
        int start = j;
        for (int i = 0; i < m && j < n; i++) if (source[i] == target[j]) j++;
        if (j == start) return -1;
        pieces++;
    }
    return pieces;
}
