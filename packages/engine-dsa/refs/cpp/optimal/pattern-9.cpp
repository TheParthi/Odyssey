vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n; r++) {
        int k = r < n ? r : 2 * n - 1 - r;
        rows.push_back(string(n - k - 1, ' ') + string(2 * k + 1, '*'));
    }
    return rows;
}
