vector<vector<int>> solve(vector<int>& nums) {
    vector<int> a = nums;
    sort(a.begin(), a.end());
    set<vector<int>> seen;
    vector<vector<int>> out;
    for (long long mask = 0; mask < (1LL << a.size()); mask++) {
        vector<int> pick;
        for (size_t k = 0; k < a.size(); k++) if ((mask >> k) & 1) pick.push_back(a[k]);
        if (seen.insert(pick).second) out.push_back(pick);
    }
    return out;
}
