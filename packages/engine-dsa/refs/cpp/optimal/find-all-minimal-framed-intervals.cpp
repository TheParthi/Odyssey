vector<vector<int>> solve(vector<int>& seq) {
    int n = seq.size();
    vector<int> mins, maxs;
    unordered_map<int, vector<int>> byKey;
    vector<vector<int>> result;
    int lastL = -1;
    for (int R = 0; R < n; R++) {
        while (!maxs.empty() && seq[maxs.back()] < seq[R]) maxs.pop_back();
        int fence = maxs.empty() ? -1 : maxs.back();
        maxs.push_back(R);
        while (!mins.empty() && seq[mins.back()] > seq[R]) {
            int gone = mins.back();
            mins.pop_back();
            byKey[seq[gone] - gone].pop_back();
        }
        vector<int>& same = byKey[seq[R] - R];
        int L = same.empty() ? -1 : same.back();
        if (L > fence && L > lastL) {
            result.push_back({L + 1, R + 1});
            lastL = L;
        }
        same.push_back(R);
        mins.push_back(R);
    }
    return result;
}
