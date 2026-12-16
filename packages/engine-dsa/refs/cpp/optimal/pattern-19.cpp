vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n; r++) {
        int k = r < n ? r : 2 * n - 1 - r;
        string stars(n - k, '*');
        rows.push_back(stars + string(2 * k, ' ') + stars);
    }
    return rows;
}
