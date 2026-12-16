vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n - 1; r++) rows.push_back(string(r < n ? r + 1 : 2 * n - 1 - r, '*'));
    return rows;
}
