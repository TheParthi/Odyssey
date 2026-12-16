int solve(int n, vector<vector<int>>& relations, vector<int>& time) {
    vector<vector<int>> next(n + 1);
    vector<int> indeg(n + 1, 0);
    for (auto& e : relations) { next[e[0]].push_back(e[1]); indeg[e[1]]++; }
    vector<long long> start(n + 1, 0);
    vector<int> q;
    for (int c = 1; c <= n; c++) if (indeg[c] == 0) q.push_back(c);
    size_t head = 0;
    long long answer = 0;
    while (head < q.size()) {
        int u = q[head++];
        long long end = start[u] + time[u - 1];
        answer = max(answer, end);
        for (int v : next[u]) {
            start[v] = max(start[v], end);
            if (--indeg[v] == 0) q.push_back(v);
        }
    }
    return (int)answer;
}
