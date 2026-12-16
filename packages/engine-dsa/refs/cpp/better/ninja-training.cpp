static int ninjaMemo(const vector<vector<int>>& points, vector<array<int, 4>>& memo, int day, int last) {
    if (day < 0) return 0;
    if (memo[day][last] != -1) return memo[day][last];
    int most = 0;
    for (int task = 0; task < 3; task++) {
        if (task != last) most = max(most, points[day][task] + ninjaMemo(points, memo, day - 1, task));
    }
    return memo[day][last] = most;
}

int solve(vector<vector<int>>& points) {
    vector<array<int, 4>> memo(points.size(), {-1, -1, -1, -1});
    return ninjaMemo(points, memo, (int)points.size() - 1, 3);
}
