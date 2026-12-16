vector<int> solve(vector<int>& nums) {
    vector<int> answer;
    for (size_t i = 0; i + 1 < nums.size(); i++) {
        int value = 0;
        for (int b = 0; b < 7; b++)
            if (((nums[i] >> b) & 1) || ((nums[i + 1] >> b) & 1)) value += 1 << b;
        answer.push_back(value);
    }
    return answer;
}
