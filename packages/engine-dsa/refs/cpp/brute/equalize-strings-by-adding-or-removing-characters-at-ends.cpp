int solve(string& initial, string& target) {
    int m = initial.size(), n = target.size();
    int best = 0;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            int len = 0;
            while (i + len < m && j + len < n && initial[i + len] == target[j + len]) len++;
            if (len > best) best = len;
        }
    return m + n - 2 * best;
}
