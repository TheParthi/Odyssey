int solve(vector<vector<int>>& graph) {
    int n = graph.size();
    for (int c = 0; c < n; c++) {
        bool ok = true;
        for (int o = 0; o < n; o++) {
            if (o == c) continue;
            bool out = graph[c][o] == 1;
            bool back = graph[o][c] == 1;
            if (out || !back) {
                ok = false;
                break;
            }
        }
        if (ok) return c;
    }
    return -1;
}
