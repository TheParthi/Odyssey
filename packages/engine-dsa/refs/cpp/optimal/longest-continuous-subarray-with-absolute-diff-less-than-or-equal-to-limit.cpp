int solve(vector<int>& nums, int limit) {
    int n = nums.size();
    vector<int> maxQ(n), minQ(n);
    int maxHead = 0, maxTail = 0, minHead = 0, minTail = 0, left = 0, best = 0;
    for (int right = 0; right < n; right++) {
        while (maxTail > maxHead && nums[maxQ[maxTail - 1]] < nums[right]) maxTail--;
        maxQ[maxTail++] = right;
        while (minTail > minHead && nums[minQ[minTail - 1]] > nums[right]) minTail--;
        minQ[minTail++] = right;
        while ((long long)nums[maxQ[maxHead]] - nums[minQ[minHead]] > limit) {
            left++;
            if (maxQ[maxHead] < left) maxHead++;
            if (minQ[minHead] < left) minHead++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
