int solve(vector<vector<int>>& grid) {
    int n = grid[0].size();
    vector<int> seen(n * n, 0);
    int count = 0;
    for (auto& row : grid) {
        for (int c1 = 0; c1 < n; c1++) {
            if (row[c1] != 1) continue;
            for (int c2 = c1 + 1; c2 < n; c2++) {
                if (row[c2] == 1) count += seen[c1 * n + c2]++;
            }
        }
    }
    return count;
}
