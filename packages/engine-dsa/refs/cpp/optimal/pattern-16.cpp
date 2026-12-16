vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) rows.push_back(string(r + 1, char('A' + r)));
    return rows;
}
