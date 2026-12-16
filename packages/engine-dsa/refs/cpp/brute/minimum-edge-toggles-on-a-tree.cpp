vector<int> solve(int n, vector<vector<int>>& edges, string& start, string& target) {
    int m = edges.size();
    bool found = false;
    vector<int> best;
    for (int mask = 0; mask < (1 << m); mask++) {
        vector<int> flip(n, 0);
        vector<int> picked;
        for (int e = 0; e < m; e++) {
            if ((mask >> e) & 1) {
                flip[edges[e][0]] ^= 1;
                flip[edges[e][1]] ^= 1;
                picked.push_back(e);
            }
        }
        bool ok = true;
        for (int v = 0; v < n; v++) {
            if (((start[v] - '0') ^ flip[v]) != target[v] - '0') {
                ok = false;
                break;
            }
        }
        if (ok && (!found || picked.size() < best.size())) {
            best = picked;
            found = true;
        }
    }
    return found ? best : vector<int>{-1};
}
