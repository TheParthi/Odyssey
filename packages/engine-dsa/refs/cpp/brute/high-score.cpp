struct HighScoreSearch {
    int n;
    vector<vector<pair<int, int>>> out;
    vector<vector<int>> back;
    vector<bool> fromStart, toEnd, used;
    long long best = 0;
    bool haveBest = false, unbounded = false;

    void forward(int u) {
        fromStart[u] = true;
        for (auto& e : out[u]) if (!fromStart[e.first]) forward(e.first);
    }

    void backward(int v) {
        toEnd[v] = true;
        for (int u : back[v]) if (!toEnd[u]) backward(u);
    }

    void paths(int u, long long score) {
        if (u == n) {
            if (!haveBest || score > best) {
                best = score;
                haveBest = true;
            }
            return;
        }
        used[u] = true;
        for (auto& e : out[u]) if (!used[e.first]) paths(e.first, score + e.second);
        used[u] = false;
    }

    void cycles(int s, int u, long long score) {
        used[u] = true;
        for (auto& e : out[u]) {
            int v = e.first;
            if (v == s && score + e.second > 0) unbounded = true;
            if (v > s && !used[v]) cycles(s, v, score + e.second);
        }
        used[u] = false;
    }
};

int solve(int n, vector<vector<int>>& tunnels) {
    HighScoreSearch h;
    h.n = n;
    h.out.assign(n + 1, {});
    h.back.assign(n + 1, {});
    for (auto& t : tunnels) {
        h.out[t[0]].push_back({t[1], t[2]});
        h.back[t[1]].push_back(t[0]);
    }
    h.fromStart.assign(n + 1, false);
    h.toEnd.assign(n + 1, false);
    h.used.assign(n + 1, false);
    h.forward(1);
    h.backward(n);
    h.paths(1, 0);
    for (int s = 1; s <= n; s++) {
        if (h.fromStart[s] && h.toEnd[s]) h.cycles(s, s, 0);
    }
    if (h.unbounded) return -1;
    return (int) h.best;
}
