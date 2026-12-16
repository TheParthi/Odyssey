int solve(vector<int>& nums) {
    unordered_map<int, int> last;
    int left = 0;
    long long count = 0;
    for (int right = 0; right < (int)nums.size(); right++) {
        auto it = last.find(nums[right]);
        if (it != last.end() && it->second >= left) left = it->second + 1;
        last[nums[right]] = right;
        count += right - left + 1;
    }
    return (int)count;
}
