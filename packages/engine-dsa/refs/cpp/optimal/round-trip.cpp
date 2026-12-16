static vector<vector<pair<int, int>>> rtAdj;
static vector<int> rtTin, rtLow;
static vector<bool> rtBridge;
static int rtTimer;

static void rtDfs(int u, int via) {
    rtTin[u] = rtLow[u] = ++rtTimer;
    for (auto [w, k] : rtAdj[u]) {
        if (rtTin[w] == 0) {
            rtDfs(w, k);
            rtLow[u] = min(rtLow[u], rtLow[w]);
            if (rtLow[w] > rtTin[u]) rtBridge[k] = true;
        } else if (k != via) rtLow[u] = min(rtLow[u], rtTin[w]);
    }
}

vector<int> solve(int n, vector<vector<int>>& edges) {
    int E = edges.size();
    rtAdj.assign(n + 1, {});
    for (int k = 0; k < E; k++) {
        rtAdj[edges[k][0]].push_back({edges[k][1], k});
        rtAdj[edges[k][1]].push_back({edges[k][0], k});
    }
    rtTin.assign(n + 1, 0); rtLow.assign(n + 1, 0); rtBridge.assign(E, false); rtTimer = 0;
    for (int s = 1; s <= n; s++) if (rtTin[s] == 0) rtDfs(s, -1);
    int e = -1;
    for (int k = 0; k < E; k++) if (!rtBridge[k]) { e = k; break; }
    if (e == -1) return {};
    int a = edges[e][0], b = edges[e][1];
    vector<int> dist(n + 1, -1);
    dist[a] = 0;
    vector<int> queue = {a};
    for (size_t q = 0; q < queue.size(); q++)
        for (auto [w, k] : rtAdj[queue[q]])
            if (k != e && dist[w] == -1) { dist[w] = dist[queue[q]] + 1; queue.push_back(w); }
    vector<int> trip = {a, b};
    int cur = b;
    while (cur != a) {
        int best = INT_MAX;
        for (auto [w, k] : rtAdj[cur]) if (k != e && dist[w] == dist[cur] - 1) best = min(best, w);
        cur = best;
        trip.push_back(cur);
    }
    return trip;
}
