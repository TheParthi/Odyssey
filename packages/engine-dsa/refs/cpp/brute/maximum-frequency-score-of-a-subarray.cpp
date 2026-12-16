int solve(vector<int>& nums, int k) {
    const long long MOD = 1000000007LL;
    long long best = 0;
    for (int start = 0; start + k <= (int)nums.size(); start++) {
        map<int, int> count;
        for (int i = start; i < start + k; i++) count[nums[i]]++;
        long long score = 0;
        for (auto& [x, c] : count) {
            long long p = 1;
            for (int t = 0; t < c; t++) p = p * x % MOD;
            score = (score + p) % MOD;
        }
        if (score > best) best = score;
    }
    return (int)best;
}
