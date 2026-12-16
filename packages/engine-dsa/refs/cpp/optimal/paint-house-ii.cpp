int solve(vector<vector<int>>& costs) {
    int k = costs[0].size(), idx = -1;
    long long min1 = 0, min2 = 0, INF = LLONG_MAX / 4;
    for (auto& row : costs) {
        long long a = INF, b = INF;
        int at = -1;
        for (int c = 0; c < k; c++) {
            long long cost = row[c] + (c == idx ? min2 : min1);
            if (cost < a) { b = a; a = cost; at = c; } else if (cost < b) b = cost;
        }
        min1 = a; min2 = b; idx = at;
    }
    return (int)min1;
}
