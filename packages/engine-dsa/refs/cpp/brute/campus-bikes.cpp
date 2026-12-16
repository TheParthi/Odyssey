vector<int> solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    int n = workers.size(), m = bikes.size();
    vector<int> answer(n, -1);
    vector<bool> taken(m, false);
    for (int round = 0; round < n; round++) {
        int bestD = INT_MAX, bestI = -1, bestJ = -1;
        for (int i = 0; i < n; i++) {
            if (answer[i] != -1) continue;
            for (int j = 0; j < m; j++) {
                if (taken[j]) continue;
                int d = abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]);
                if (d < bestD) { bestD = d; bestI = i; bestJ = j; }
            }
        }
        answer[bestI] = bestJ;
        taken[bestJ] = true;
    }
    return answer;
}
