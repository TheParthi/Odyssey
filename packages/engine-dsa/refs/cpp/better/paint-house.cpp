static long long paintMemo(vector<vector<int>>& costs, vector<array<long long, 4>>& memo, int i, int prev) {
    if (i == (int)costs.size()) return 0;
    if (memo[i][prev + 1] != -1) return memo[i][prev + 1];
    long long best = LLONG_MAX;
    for (int c = 0; c < 3; c++)
        if (c != prev) best = min(best, costs[i][c] + paintMemo(costs, memo, i + 1, c));
    memo[i][prev + 1] = best;
    return best;
}

int solve(vector<vector<int>>& costs) {
    vector<array<long long, 4>> memo(costs.size());
    for (auto& m : memo) m.fill(-1);
    return (int)paintMemo(costs, memo, 0, -1);
}
