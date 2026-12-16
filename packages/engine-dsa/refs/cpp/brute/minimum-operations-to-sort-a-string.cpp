int solve(string& s) {
    string goal = s;
    sort(goal.begin(), goal.end());
    map<string, int> dist;
    dist[s] = 0;
    vector<string> queue{s};
    size_t head = 0;
    while (head < queue.size()) {
        string cur = queue[head++];
        if (cur == goal) return dist[cur];
        int n = cur.size();
        for (int i = 0; i < n; i++) {
            for (int j = i + 2; j <= n; j++) {
                if (i == 0 && j == n) continue;
                string next = cur;
                sort(next.begin() + i, next.begin() + j);
                if (!dist.count(next)) {
                    dist[next] = dist[cur] + 1;
                    queue.push_back(next);
                }
            }
        }
    }
    return -1;
}
