vector<int> solve(int n, int m, vector<int>& group, vector<vector<int>>& beforeItems) {
    vector<int> gid(n);
    for (int i = 0; i < n; i++) gid[i] = group[i] == -1 ? m + i : group[i];
    vector<char> placed(n, 0);
    vector<int> order;
    auto allPlaced = [&](const vector<int>& list) {
        for (int b : list) {
            if (!placed[b]) return false;
        }
        return true;
    };
    while ((int)order.size() < n) {
        int start = -1;
        for (int i = 0; i < n && start == -1; i++) {
            bool free = !placed[i] && allPlaced(beforeItems[i]);
            bool outsideDone = true;
            for (int t = 0; t < n && outsideDone; t++) {
                if (gid[t] != gid[i]) continue;
                for (int b : beforeItems[t]) {
                    if (!placed[b] && gid[b] != gid[i]) outsideDone = false;
                }
            }
            if (free && outsideDone) start = i;
        }
        if (start == -1) return {};
        int g = gid[start];
        int left = 0;
        for (int i = 0; i < n; i++) {
            if (gid[i] == g) left++;
        }
        while (left > 0) {
            int next = -1;
            for (int j = 0; j < n && next == -1; j++) {
                if (!placed[j] && gid[j] == g && allPlaced(beforeItems[j])) next = j;
            }
            if (next == -1) return {};
            placed[next] = 1;
            order.push_back(next);
            left--;
        }
    }
    return order;
}
