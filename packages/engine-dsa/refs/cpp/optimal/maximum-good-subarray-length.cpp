int solve(vector<int>& nums, vector<int>& badNumbers) {
    unordered_set<int> bad(badNumbers.begin(), badNumbers.end());
    unordered_map<int, int> count;
    int left = 0, best = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        if (bad.count(nums[right])) count[nums[right]]++;
        while (count.size() == bad.size()) {
            int y = nums[left];
            if (bad.count(y) && --count[y] == 0) count.erase(y);
            left++;
        }
        best = max(best, right - left + 1);
    }
    return best;
}
