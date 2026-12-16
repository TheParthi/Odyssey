int solve(vector<int>& nums) {
    int n = nums.size();
    vector<bool> ok(n, true);
    long long maxLeft = LLONG_MIN;
    for (int i = 0; i < n; i++) {
        if (nums[i] < maxLeft) ok[i] = false;
        maxLeft = max(maxLeft, (long long)nums[i]);
    }
    long long minRight = LLONG_MAX;
    int count = 0;
    for (int i = n - 1; i >= 0; i--) {
        if (nums[i] > minRight) ok[i] = false;
        minRight = min(minRight, (long long)nums[i]);
        if (ok[i]) count++;
    }
    return count;
}
