int solve(vector<int>& nums, int k) {
    int n = nums.size(), count = 0;
    for (int i = 0; i < n; i++) {
        int greater = 0;
        for (int j = 0; j < n; j++) {
            if (nums[j] > nums[i]) greater++;
        }
        if (greater >= k) count++;
    }
    return count;
}
