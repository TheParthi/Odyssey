int solve(string& a, string& b) {
    int best = 0;
    int n = a.size(), m = b.size();
    for (int i = 0; i < n; i++) {
        for (int j = 0; j < m; j++) {
            int rows = n - i, cols = m - j;
            vector<vector<int>> L(rows + 1, vector<int>(cols + 1, 0));
            for (int x = 1; x <= rows; x++) {
                for (int y = 1; y <= cols; y++) {
                    if (a[i + x - 1] == b[j + y - 1]) L[x][y] = L[x - 1][y - 1] + 1;
                    else L[x][y] = max(L[x - 1][y], L[x][y - 1]);
                    best = max(best, 4 * L[x][y] - x - y);
                }
            }
        }
    }
    return best;
}
