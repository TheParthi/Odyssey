static long long countFree(vector<int>& nums, int k, vector<int>& chosen, int i) {
    if (i == (int)nums.size()) return 1;
    long long ways = countFree(nums, k, chosen, i + 1);
    bool fits = find(chosen.begin(), chosen.end(), nums[i] - k) == chosen.end() && find(chosen.begin(), chosen.end(), nums[i] + k) == chosen.end();
    if (fits) {
        chosen.push_back(nums[i]);
        ways += countFree(nums, k, chosen, i + 1);
        chosen.pop_back();
    }
    return ways;
}

int solve(vector<int>& nums, int k) {
    vector<int> chosen;
    return (int)countFree(nums, k, chosen, 0);
}
