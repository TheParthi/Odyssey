int solve(vector<int>& nums, int k) {
    unordered_map<int, int> count;
    int rep = 0, left = 0, best = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        if (++count[nums[right]] == 2) rep++;
        while (rep > k) {
            if (--count[nums[left]] == 1) rep--;
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
