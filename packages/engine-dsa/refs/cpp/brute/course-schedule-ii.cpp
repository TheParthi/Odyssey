vector<int> solve(int n, vector<vector<int>>& prereq) {
    vector<bool> done(n, false);
    vector<int> order;
    while ((int)order.size() < n) {
        int pick = -1;
        for (int c = 0; c < n && pick == -1; c++) {
            if (done[c]) continue;
            bool ready = true;
            for (auto& p : prereq) if (p[0] == c && !done[p[1]]) { ready = false; break; }
            if (ready) pick = c;
        }
        if (pick == -1) return {};
        done[pick] = true;
        order.push_back(pick);
    }
    return order;
}
