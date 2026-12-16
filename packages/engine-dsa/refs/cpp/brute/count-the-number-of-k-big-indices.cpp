int solve(vector<int>& nums, int k) {
    int n = (int)nums.size();
    int count = 0;
    for (int i = 0; i < n; i++) {
        int leftLess = 0, rightLess = 0;
        for (int a = 0; a < i; a++) if (nums[a] < nums[i]) leftLess++;
        for (int b = i + 1; b < n; b++) if (nums[b] < nums[i]) rightLess++;
        if (leftLess >= k && rightLess >= k) count++;
    }
    return count;
}
