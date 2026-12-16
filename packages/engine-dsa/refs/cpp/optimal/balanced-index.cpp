int solve(vector<int>& nums) {
    int n = nums.size();
    long long cap = 1;
    for (int x : nums) cap += x;
    vector<long long> right(n, 1);
    for (int i = n - 2; i >= 0; i--) right[i] = min(cap, right[i + 1] * nums[i + 1]);
    long long left = 0;
    for (int i = 0; i < n; i++) {
        if (left == right[i]) return i;
        left += nums[i];
    }
    return -1;
}
