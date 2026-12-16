int solve(vector<int>& nums) {
    int total = 0, curMax = 0, bestMax = nums[0], curMin = 0, bestMin = nums[0];
    for (int x : nums) {
        total += x;
        curMax = max(curMax + x, x);
        bestMax = max(bestMax, curMax);
        curMin = min(curMin + x, x);
        bestMin = min(bestMin, curMin);
    }
    if (bestMax < 0) return bestMax;
    return max(bestMax, total - bestMin);
}
