static int assignMask(vector<vector<int>>& workers, vector<vector<int>>& bikes, vector<int>& memo, int i, int mask) {
    if (i == (int)workers.size()) return 0;
    if (memo[mask] != -1) return memo[mask];
    int best = INT_MAX;
    for (int j = 0; j < (int)bikes.size(); j++) {
        if (!(mask & (1 << j))) {
            int d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]);
            best = min(best, d + assignMask(workers, bikes, memo, i + 1, mask | (1 << j)));
        }
    }
    memo[mask] = best;
    return best;
}

int solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    vector<int> memo(1 << bikes.size(), -1);
    return assignMask(workers, bikes, memo, 0, 0);
}
