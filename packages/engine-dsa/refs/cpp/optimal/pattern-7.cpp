vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) rows.push_back(string(n - r - 1, ' ') + string(2 * r + 1, '*'));
    return rows;
}
