int solve(vector<int>& nums1, vector<int>& nums2) {
    const long long MOD = 1000000007LL;
    unordered_map<int, long long> ways;
    long long count = 0;
    for (int i = 0; i < (int)nums1.size(); i++) {
        ways[0] = (ways[0] + 1) % MOD;
        unordered_map<int, long long> next;
        for (auto& [d, c] : ways) {
            next[d + nums1[i]] = (next[d + nums1[i]] + c) % MOD;
            next[d - nums2[i]] = (next[d - nums2[i]] + c) % MOD;
        }
        ways.swap(next);
        auto it = ways.find(0);
        if (it != ways.end()) count = (count + it->second) % MOD;
    }
    return (int)count;
}
