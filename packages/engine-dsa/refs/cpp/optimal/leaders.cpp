vector<int> solve(vector<int>& nums) {
    vector<int> out;
    long long mx = LLONG_MIN;
    for (int i = (int)nums.size() - 1; i >= 0; i--)
        if (nums[i] > mx) { out.push_back(nums[i]); mx = nums[i]; }
    reverse(out.begin(), out.end());
    return out;
}
