vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        string s;
        for (int i = 0; i < n - r; i++) s += char('A' + i);
        rows.push_back(s);
    }
    return rows;
}
