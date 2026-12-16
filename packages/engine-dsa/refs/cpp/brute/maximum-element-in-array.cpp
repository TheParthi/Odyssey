int solve(vector<int>& nums) {
    int answer = nums[0];
    for (int i = 0; i < (int)nums.size(); i++) {
        bool beaten = false;
        for (int j = 0; j < (int)nums.size(); j++) {
            if (nums[j] > nums[i]) beaten = true;
        }
        if (!beaten) answer = nums[i];
    }
    return answer;
}
