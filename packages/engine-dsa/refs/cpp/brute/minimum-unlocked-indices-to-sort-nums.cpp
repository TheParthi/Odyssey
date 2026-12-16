int solve(vector<int>& nums, vector<int>& locked) {
    int n = nums.size();
    for (int a = 0; a < n; a++) for (int b = a + 1; b < n; b++) if (nums[a] == 3 && nums[b] == 1) return -1;
    int unlocks = 0;
    for (int i = 0; i + 1 < n; i++) {
        int leftMax = 0, rightMin = 4;
        for (int a = 0; a <= i; a++) leftMax = max(leftMax, nums[a]);
        for (int b = i + 1; b < n; b++) rightMin = min(rightMin, nums[b]);
        if (leftMax > rightMin && locked[i] == 1) unlocks++;
    }
    return unlocks;
}
