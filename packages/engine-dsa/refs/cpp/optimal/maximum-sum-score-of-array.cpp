int solve(vector<int>& nums) {
    long long total = 0;
    for (int x : nums) total += x;
    long long prefix = 0, best = LLONG_MIN;
    for (int x : nums) {
        prefix += x;
        long long suffix = total - prefix + x;
        best = max({best, prefix, suffix});
    }
    return (int)best;
}
