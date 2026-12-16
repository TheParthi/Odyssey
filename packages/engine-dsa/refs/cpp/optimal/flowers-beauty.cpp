vector<int> solve(vector<int>& nums) {
    unordered_map<int, long long> freq;
    int lo = nums[0], hi = nums[0];
    for (int x : nums) { freq[x]++; lo = min(lo, x); hi = max(hi, x); }
    long long n = nums.size();
    if (lo == hi) return {0, (int)(n * (n - 1) / 2)};
    return {hi - lo, (int)(freq[lo] * freq[hi])};
}
