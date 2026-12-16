vector<int> solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    int n = workers.size(), m = bikes.size(), left = n;
    vector<array<int, 3>> pairs;
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            pairs.push_back({abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1]), i, j});
    sort(pairs.begin(), pairs.end());
    vector<int> answer(n, -1);
    vector<bool> taken(m, false);
    for (size_t p = 0; p < pairs.size() && left > 0; p++) {
        int i = pairs[p][1], j = pairs[p][2];
        if (answer[i] == -1 && !taken[j]) { answer[i] = j; taken[j] = true; left--; }
    }
    return answer;
}
