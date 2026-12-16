static long long mergeGo(const vector<vector<int>>& cur) {
    if (cur.size() == 1) return 0;
    long long best = LLONG_MAX;
    for (size_t i = 0; i < cur.size(); i++) {
        for (size_t j = i + 1; j < cur.size(); j++) {
            const vector<int>& a = cur[i];
            const vector<int>& b = cur[j];
            long long cost = (long long)a.size() + (long long)b.size() + llabs((long long)a[(a.size() - 1) >> 1] - (long long)b[(b.size() - 1) >> 1]);
            vector<int> merged = a;
            merged.insert(merged.end(), b.begin(), b.end());
            sort(merged.begin(), merged.end());
            vector<vector<int>> rest;
            for (size_t k = 0; k < cur.size(); k++)
                if (k != i && k != j) rest.push_back(cur[k]);
            rest.push_back(merged);
            best = min(best, cost + mergeGo(rest));
        }
    }
    return best;
}

int solve(vector<vector<int>>& lists) {
    return (int)mergeGo(lists);
}
