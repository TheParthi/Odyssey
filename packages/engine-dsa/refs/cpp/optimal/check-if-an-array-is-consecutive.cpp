bool solve(vector<int>& nums) {
    unordered_set<int> seen;
    long long lo = nums[0], hi = nums[0];
    for (int x : nums) {
        if (!seen.insert(x).second) return false;
        lo = min(lo, (long long)x);
        hi = max(hi, (long long)x);
    }
    return hi - lo + 1 == (long long)nums.size();
}
