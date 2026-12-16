vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string up;
        for (int i = 0; i <= r; i++) up += char('A' + i);
        string down(up.rbegin() + 1, up.rend());
        rows.push_back(string(n - r - 1, ' ') + up + down);
    }
    return rows;
}
