int solve(vector<int>& nums) {
    long long total = 0, keep = LLONG_MAX;
    for (int x : nums) total += x;
    if (nums.size() % 2 == 1) for (int x : nums) keep = min(keep, (long long)x);
    else for (size_t i = 0; i + 1 < nums.size(); i++) keep = min(keep, (long long)nums[i] + nums[i + 1]);
    return (int)(total - keep);
}
