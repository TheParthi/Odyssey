static void vapVisit(int node, map<int, vector<int>>& out, vector<vector<int>>& route) {
    auto it = out.find(node);
    if (it == out.end()) return;
    while (!out[node].empty()) {
        int to = out[node].back(); out[node].pop_back();
        vapVisit(to, out, route);
        route.push_back({node, to});
    }
}
vector<vector<int>> solve(vector<vector<int>>& pairs) {
    map<int, vector<int>> out;
    map<int, int> bal;
    for (auto& p : pairs) { out[p[0]].push_back(p[1]); bal[p[0]]++; bal[p[1]]--; }
    for (auto& [k, l] : out) sort(l.rbegin(), l.rend());
    int start = out.begin()->first;
    for (auto& [k, d] : bal) if (d == 1) start = k;
    vector<vector<int>> route;
    vapVisit(start, out, route);
    reverse(route.begin(), route.end());
    return route;
}
