bool solve(vector<vector<string>>& equations, vector<double>& values) {
    map<string, vector<pair<string, double>>> adj;
    for (size_t i = 0; i < equations.size(); i++) {
        string a = equations[i][0], b = equations[i][1];
        double found = -1;
        vector<pair<string, double>> stack = {{a, 1.0}};
        set<string> seen = {a};
        while (!stack.empty()) {
            auto top = stack.back();
            stack.pop_back();
            if (top.first == b) {
                found = top.second;
                break;
            }
            auto it = adj.find(top.first);
            if (it == adj.end()) continue;
            for (auto& e : it->second) {
                if (!seen.count(e.first)) {
                    seen.insert(e.first);
                    stack.push_back({e.first, top.second * e.second});
                }
            }
        }
        if (found != -1 && fabs(found - values[i]) >= 1e-5) return true;
        adj[a].push_back({b, values[i]});
        adj[b].push_back({a, 1 / values[i]});
    }
    return false;
}
