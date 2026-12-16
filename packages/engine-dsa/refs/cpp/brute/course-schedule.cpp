bool solve(int n, vector<vector<int>>& prereq) {
    vector<bool> done(n, false);
    int taken = 0;
    bool progress = true;
    while (progress) {
        progress = false;
        for (int c = 0; c < n; c++) {
            if (done[c]) continue;
            bool ready = true;
            for (auto& p : prereq) if (p[0] == c && !done[p[1]]) { ready = false; break; }
            if (ready) {
                done[c] = true;
                taken++;
                progress = true;
            }
        }
    }
    return taken == n;
}
