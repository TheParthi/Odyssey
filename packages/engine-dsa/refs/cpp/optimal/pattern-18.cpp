vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        int from = n - 1 - r;
        string s;
        for (int i = 0; i <= r; i++) s += char('A' + from + i);
        rows.push_back(s);
    }
    return rows;
}
