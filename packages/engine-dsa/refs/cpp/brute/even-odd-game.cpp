string solve(vector<int>& nums) {
    int n = nums.size();
    unordered_map<int, long long> memo;
    function<long long(int, bool)> diff = [&](int mask, bool first) -> long long {
        if (mask == (1 << n) - 1) return 0;
        auto it = memo.find(mask);
        if (it != memo.end()) return it->second;
        long long best = LLONG_MIN;
        for (int i = 0; i < n; i++) {
            if (mask & (1 << i)) continue;
            int x = nums[i];
            long long gain = first ? (x % 2 == 0 ? x : 0) : (x % 2 == 1 ? x : 0);
            best = max(best, gain - diff(mask | (1 << i), !first));
        }
        memo[mask] = best;
        return best;
    };
    long long d = diff(0, true);
    if (d > 0) return "First";
    if (d < 0) return "Second";
    return "Draw";
}
