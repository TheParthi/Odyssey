static int atMost(const vector<int>& nums, int g) {
    unordered_map<int, int> count;
    int left = 0, total = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        count[nums[right]]++;
        while ((int)count.size() > g) {
            if (--count[nums[left]] == 0) count.erase(nums[left]);
            left++;
        }
        total += right - left + 1;
    }
    return total;
}

int solve(vector<int>& nums, int k) {
    return atMost(nums, k) - atMost(nums, k - 1);
}
