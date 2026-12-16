static int cycleCost(vector<int>& nums, int s) {
    int n = nums.size(), total = 0;
    vector<bool> seen(n, false);
    for (int i = 0; i < n; i++) {
        if (seen[i] || nums[i] == (i + s) % n) continue;
        int len = 0, k = i;
        bool hasHole = false;
        while (!seen[k]) {
            seen[k] = true;
            hasHole = hasHole || nums[k] == 0;
            len++;
            k = (nums[k] - s + n) % n;
        }
        total += hasHole ? len - 1 : len + 1;
    }
    return total;
}

int solve(vector<int>& nums) {
    return min(cycleCost(nums, 0), cycleCost(nums, 1));
}
