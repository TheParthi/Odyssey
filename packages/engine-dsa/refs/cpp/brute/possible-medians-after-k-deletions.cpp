vector<int> solve(vector<int>& nums, int K) {
    int n = nums.size();
    int keep = n - K;
    set<int> found;
    for (int mask = 0; mask < (1 << n); mask++) {
        vector<int> kept;
        for (int i = 0; i < n; i++)
            if ((mask >> i) & 1) kept.push_back(nums[i]);
        if ((int)kept.size() != keep) continue;
        sort(kept.begin(), kept.end());
        found.insert(kept[(keep + 1) / 2 - 1]);
    }
    return vector<int>(found.begin(), found.end());
}
