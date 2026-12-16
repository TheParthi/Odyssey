int solve(vector<int>& nums) {
    int count = 0, n = nums.size();
    for (int i = 0; i < n; i++) {
        bool ok = true;
        for (int j = 0; j < n; j++) if ((j < i && nums[j] > nums[i]) || (j > i && nums[j] < nums[i])) ok = false;
        if (ok) count++;
    }
    return count;
}
