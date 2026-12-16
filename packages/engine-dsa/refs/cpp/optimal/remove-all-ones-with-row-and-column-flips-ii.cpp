int solve(vector<vector<int>>& grid) {
    int m = grid.size(), n = grid[0].size();
    vector<int> rowMask(m, 0), colMask(n, 0);
    int start = 0;
    for (int i = 0; i < m; i++)
        for (int j = 0; j < n; j++) {
            int bit = 1 << (i * n + j);
            rowMask[i] |= bit;
            colMask[j] |= bit;
            if (grid[i][j] == 1) start |= bit;
        }
    unordered_set<int> seen{start};
    vector<int> level{start};
    int ops = 0;
    while (!seen.count(0)) {
        vector<int> next;
        for (int mask : level)
            for (int cell = 0; cell < m * n; cell++)
                if ((mask >> cell) & 1) {
                    int after = mask & ~(rowMask[cell / n] | colMask[cell % n]);
                    if (seen.insert(after).second) next.push_back(after);
                }
        level = next;
        ops++;
    }
    return ops;
}
