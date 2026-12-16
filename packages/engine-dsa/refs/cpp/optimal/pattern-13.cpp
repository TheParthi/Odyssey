vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < n; r++) {
        int start = r * (r + 1) / 2 + 1;
        string s;
        for (int i = 0; i <= r; i++) {
            if (i) s += ' ';
            s += to_string(start + i);
        }
        rows.push_back(s);
    }
    return rows;
}
