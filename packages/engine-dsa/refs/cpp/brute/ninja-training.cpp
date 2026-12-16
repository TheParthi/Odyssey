static int ninjaBest(const vector<vector<int>>& points, int day, int last) {
    if (day < 0) return 0;
    int most = 0;
    for (int task = 0; task < 3; task++) {
        if (task != last) most = max(most, points[day][task] + ninjaBest(points, day - 1, task));
    }
    return most;
}

int solve(vector<vector<int>>& points) {
    return ninjaBest(points, (int)points.size() - 1, 3);
}
