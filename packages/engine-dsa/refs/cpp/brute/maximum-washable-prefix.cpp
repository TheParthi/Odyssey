int solve(vector<int>& plates) {
    int n = plates.size();
    function<bool(int, const vector<int>&, int, vector<vector<int>>, int)> canFinish =
        [&](int k, const vector<int>& need, int i, vector<vector<int>> st, int w) -> bool {
        int done = w;
        while (!st.empty() && done < k && st[0].back() == need[done]) {
            st[0].pop_back();
            done++;
            if (st[0].empty()) st.erase(st.begin());
        }
        if (i == k) return done == k;
        for (size_t j = 0; j <= st.size(); j++) {
            if (j < st.size() && st[j].back() < plates[i]) continue;
            vector<vector<int>> next = st;
            if (j == next.size()) next.push_back({});
            next[j].push_back(plates[i]);
            if (canFinish(k, need, i + 1, next, done)) return true;
        }
        return false;
    };
    for (int k = 2; k <= n; k++) {
        vector<int> need(plates.begin(), plates.begin() + k);
        sort(need.begin(), need.end());
        if (!canFinish(k, need, 0, {}, 0)) return k - 1;
    }
    return n;
}
