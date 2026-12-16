int solve(vector<vector<int>>& dungeon) {
    int m = dungeon.size(), n = dungeon[0].size();
    vector<long long> need(n + 1, LLONG_MAX / 4);
    need[n - 1] = 1;
    for (int r = m - 1; r >= 0; r--) {
        for (int c = n - 1; c >= 0; c--) {
            long long after = min(need[c], need[c + 1]);
            need[c] = max(1LL, after - dungeon[r][c]);
        }
    }
    return (int)need[0];
}
