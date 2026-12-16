static long long paintPHM(vector<vector<int>>& c, int i, int prev, vector<vector<long long>>& memo) {
    if (i == (int)c.size()) return 0;
    if (memo[i][prev + 1] != -1) return memo[i][prev + 1];
    long long best = LLONG_MAX / 4;
    int k = c[0].size();
    for (int col = 0; col < k; col++) if (col != prev) best = min(best, c[i][col] + paintPHM(c, i + 1, col, memo));
    return memo[i][prev + 1] = best;
}

int solve(vector<vector<int>>& costs) {
    vector<vector<long long>> memo(costs.size(), vector<long long>(costs[0].size() + 1, -1));
    return (int)paintPHM(costs, 0, -1, memo);
}
