vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        int first = (r + 1) % 2;
        string s;
        for (int i = 0; i <= r; i++) s += char('0' + (first + i) % 2);
        rows.push_back(s);
    }
    return rows;
}
