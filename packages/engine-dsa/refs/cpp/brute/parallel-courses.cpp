int solve(int n, vector<vector<int>>& relations) {
    vector<bool> done(n + 1, false);
    int taken = 0, semesters = 0;
    while (taken < n) {
        vector<int> ready;
        for (int c = 1; c <= n; c++) {
            if (done[c]) continue;
            bool ok = true;
            for (auto& rel : relations) if (rel[1] == c && !done[rel[0]]) ok = false;
            if (ok) ready.push_back(c);
        }
        if (ready.empty()) return -1;
        for (int c : ready) done[c] = true;
        taken += ready.size();
        semesters++;
    }
    return semesters;
}
