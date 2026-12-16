vector<int> solve(int n, vector<vector<int>>& roads, vector<int>& appleCost, int k) {
    const long long INF = LLONG_MAX / 4;
    vector<vector<long long>> dist(n, vector<long long>(n, INF));
    for (int i = 0; i < n; i++) dist[i][i] = 0;
    for (auto& r : roads) {
        dist[r[0]][r[1]] = r[2];
        dist[r[1]][r[0]] = r[2];
    }
    for (int via = 0; via < n; via++)
        for (int i = 0; i < n; i++)
            for (int j = 0; j < n; j++)
                if (dist[i][via] + dist[via][j] < dist[i][j]) dist[i][j] = dist[i][via] + dist[via][j];
    vector<int> answer;
    for (int i = 0; i < n; i++) {
        long long best = LLONG_MAX;
        for (int j = 0; j < n; j++) {
            if (dist[i][j] >= INF) continue;
            best = min(best, appleCost[j] + (long long)(k + 1) * dist[i][j]);
        }
        answer.push_back((int)best);
    }
    return answer;
}
