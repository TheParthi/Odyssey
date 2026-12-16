int needFrom(vector<vector<int>>& d, int r, int c) {
    int m = d.size(), n = d[0].size();
    if (r == m - 1 && c == n - 1) return max(1, 1 - d[r][c]);
    int after = INT_MAX;
    if (r + 1 < m) after = min(after, needFrom(d, r + 1, c));
    if (c + 1 < n) after = min(after, needFrom(d, r, c + 1));
    return max(1, after - d[r][c]);
}

int solve(vector<vector<int>>& dungeon) {
    return needFrom(dungeon, 0, 0);
}
