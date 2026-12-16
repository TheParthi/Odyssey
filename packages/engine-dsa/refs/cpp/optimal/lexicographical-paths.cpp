string solve(int n, vector<string>& grid) {
    vector<int> rows = {0};
    string out(1, grid[0][0]);
    vector<char> seen(n, 0);
    for (int d = 1; d < 2 * n - 1; d++) {
        vector<int> cand;
        for (int r : rows) {
            if (r + 1 < n && !seen[r + 1]) { seen[r + 1] = 1; cand.push_back(r + 1); }
            if (d - r < n && !seen[r]) { seen[r] = 1; cand.push_back(r); }
        }
        char low = 'Z';
        for (int r : cand) low = min(low, grid[r][d - r]);
        vector<int> next;
        for (int r : cand) { seen[r] = 0; if (grid[r][d - r] == low) next.push_back(r); }
        rows = next;
        out += low;
    }
    return out;
}
