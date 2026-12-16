int solve(vector<int>& nums) {
    unordered_map<int, int> count;
    for (int x : nums) count[x]++;
    int answer = nums[0];
    for (auto& [value, c] : count)
        if (c * 2 > (int)nums.size()) answer = value;
    return answer;
}
