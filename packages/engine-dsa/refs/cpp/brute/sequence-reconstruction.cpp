static void extendSeq(int size, int n, vector<vector<int>>& before, vector<bool>& placed, int& found) {
    if (size == n) {
        found++;
        return;
    }
    for (int v = 1; v <= n; v++) {
        if (found < 2 && !placed[v]) {
            bool ok = true;
            for (int w : before[v]) if (!placed[w]) { ok = false; break; }
            if (!ok) continue;
            placed[v] = true;
            extendSeq(size + 1, n, before, placed, found);
            placed[v] = false;
        }
    }
}

bool solve(vector<int>& nums, vector<vector<int>>& sequences) {
    int n = nums.size();
    vector<vector<int>> before(n + 1);
    for (auto& s : sequences)
        for (size_t p = 1; p < s.size(); p++) before[s[p]].push_back(s[p - 1]);
    vector<bool> placed(n + 1, false);
    int found = 0;
    extendSeq(0, n, before, placed, found);
    return found == 1;
}
