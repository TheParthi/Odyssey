static int atMost(const vector<int>& nums, int g) {
    int left = 0, odd = 0, count = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        odd += nums[right] % 2;
        while (odd > g) {
            odd -= nums[left] % 2;
            left++;
        }
        count += right - left + 1;
    }
    return count;
}

int solve(vector<int>& nums, int k) {
    return atMost(nums, k) - atMost(nums, k - 1);
}
