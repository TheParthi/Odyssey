vector<string> solve(int n) {
    vector<string> rows;
    for (int r = 0; r < 2 * n - 1; r++) {
        int k = r < n ? r + 1 : 2 * n - 1 - r;
        string stars(k, '*');
        rows.push_back(stars + string(2 * (n - k), ' ') + stars);
    }
    return rows;
}
