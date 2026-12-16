int solve(vector<vector<int>>& M) {
    int n = M.size();
    vector<int> knownBy(n, 0), knows(n, 0);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < n; j++)
            if (M[i][j] == 1) { knows[i]++; knownBy[j]++; }
    for (int p = 0; p < n; p++) if (knownBy[p] == n - 1 && knows[p] == 0) return p;
    return -1;
}
