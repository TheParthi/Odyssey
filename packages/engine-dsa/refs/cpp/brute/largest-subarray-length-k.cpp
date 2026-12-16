vector<int> solve(vector<int>& nums, int k) {
    int best = 0;
    for (int s = 1; s + k <= (int)nums.size(); s++)
        for (int t = 0; t < k; t++)
            if (nums[s + t] != nums[best + t]) { if (nums[s + t] > nums[best + t]) best = s; break; }
    return vector<int>(nums.begin() + best, nums.begin() + best + k);
}
