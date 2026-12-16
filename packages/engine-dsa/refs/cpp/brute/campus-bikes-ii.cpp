static int assignBikes(vector<vector<int>>& workers, vector<vector<int>>& bikes, vector<bool>& used, int i) {
    if (i == (int)workers.size()) return 0;
    int best = INT_MAX;
    for (int j = 0; j < (int)bikes.size(); j++) {
        if (!used[j]) {
            int d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]);
            used[j] = true;
            best = min(best, d + assignBikes(workers, bikes, used, i + 1));
            used[j] = false;
        }
    }
    return best;
}

int solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    vector<bool> used(bikes.size(), false);
    return assignBikes(workers, bikes, used, 0);
}
