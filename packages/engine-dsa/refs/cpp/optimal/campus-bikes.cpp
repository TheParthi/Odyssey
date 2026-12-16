vector<int> solve(vector<vector<int>>& workers, vector<vector<int>>& bikes) {
    int n = workers.size(), m = bikes.size(), maxD = 18, left = n;
    vector<vector<pair<int, int>>> buckets(maxD + 1);
    for (int i = 0; i < n; i++)
        for (int j = 0; j < m; j++)
            buckets[abs(workers[i][0] - bikes[j][0]) + abs(workers[i][1] - bikes[j][1])].push_back({i, j});
    vector<int> answer(n, -1);
    vector<bool> taken(m, false);
    for (int d = 0; d <= maxD && left > 0; d++)
        for (auto& p : buckets[d])
            if (answer[p.first] == -1 && !taken[p.second]) { answer[p.first] = p.second; taken[p.second] = true; left--; }
    return answer;
}
