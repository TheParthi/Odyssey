int solve(vector<vector<int>>& grid) {
    int maxVal = 0;
    for (auto& row : grid) for (int x : row) maxVal = max(maxVal, x);
    int bits = 0;
    while ((1LL << bits) <= maxVal) bits++;
    int ans = (int)((1LL << bits) - 1);
    for (int b = bits - 1; b >= 0; b--) {
        int trial = ans & ~(1 << b);
        bool allRows = true;
        for (auto& row : grid) {
            bool rowOk = false;
            for (int x : row) if ((x | trial) == trial) { rowOk = true; break; }
            if (!rowOk) { allRows = false; break; }
        }
        if (allRows) ans = trial;
    }
    return ans;
}
