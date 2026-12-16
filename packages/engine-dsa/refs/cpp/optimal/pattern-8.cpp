vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) rows.push_back(string(r, ' ') + string(2 * (n - r) - 1, '*'));
    return rows;
}
