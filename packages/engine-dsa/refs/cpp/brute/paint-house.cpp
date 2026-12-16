static long long paintHouse(vector<vector<int>>& costs, int i, int prev) {
    if (i == (int)costs.size()) return 0;
    long long best = LLONG_MAX;
    for (int c = 0; c < 3; c++)
        if (c != prev) best = min(best, costs[i][c] + paintHouse(costs, i + 1, c));
    return best;
}

int solve(vector<vector<int>>& costs) {
    return (int)paintHouse(costs, 0, -1);
}
