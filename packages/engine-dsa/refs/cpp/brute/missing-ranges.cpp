vector<vector<int>> solve(vector<int>& nums, int lower, int upper) {
    set<int> present(nums.begin(), nums.end());
    vector<vector<int>> out;
    long long start = LLONG_MIN;
    for (long long x = lower; x <= upper; x++) {
        bool has = present.count((int)x) > 0;
        if (!has && start == LLONG_MIN) start = x;
        else if (has && start != LLONG_MIN) { out.push_back({(int)start, (int)(x - 1)}); start = LLONG_MIN; }
    }
    if (start != LLONG_MIN) out.push_back({(int)start, upper});
    return out;
}
