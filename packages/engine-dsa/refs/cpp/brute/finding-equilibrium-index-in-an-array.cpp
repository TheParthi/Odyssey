int solve(vector<int>& nums) {
    int n = (int)nums.size();
    for (int i = 0; i < n; i++) {
        long long left = 0;
        for (int a = 0; a < i; a++) left += nums[a];
        long long right = 0;
        for (int b = i + 1; b < n; b++) right += nums[b];
        if (left == right) return i;
    }
    return -1;
}
