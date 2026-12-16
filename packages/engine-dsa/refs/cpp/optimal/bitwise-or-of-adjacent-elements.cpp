vector<int> solve(vector<int>& nums) {
    vector<int> answer;
    for (int i = 0; i + 1 < (int)nums.size(); i++) answer.push_back(nums[i] | nums[i + 1]);
    return answer;
}
