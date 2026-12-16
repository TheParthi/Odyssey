int solve(vector<int>& nums) {
    vector<long long> sums{0};
    for (int x : nums) {
        size_t sz = sums.size();
        for (size_t i = 0; i < sz; i++) sums.push_back(sums[i] + x);
    }
    long long ans = 0;
    for (long long s : sums) ans |= s;
    return (int)ans;
}
