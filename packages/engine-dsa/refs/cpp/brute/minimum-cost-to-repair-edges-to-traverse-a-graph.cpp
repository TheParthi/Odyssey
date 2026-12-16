int solve(int n, vector<vector<int>>& edges, int k) {
    set<int> costs;
    for (auto& e : edges) costs.insert(e[2]);
    for (int money : costs) {
        vector<int> d(n, -1), queue{0};
        d[0] = 0;
        for (size_t h = 0; h < queue.size(); h++) {
            int x = queue[h];
            for (auto& e : edges) {
                int y = e[0] == x ? e[1] : e[1] == x ? e[0] : -1;
                if (y != -1 && e[2] <= money && d[y] == -1) { d[y] = d[x] + 1; queue.push_back(y); }
            }
        }
        if (d[n - 1] != -1 && d[n - 1] <= k) return money;
    }
    return -1;
}
