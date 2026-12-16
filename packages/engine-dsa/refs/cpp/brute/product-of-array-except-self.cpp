vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<int> answer;
    for (int i = 0; i < n; i++) {
        long long product = 1;
        for (int j = 0; j < n; j++) {
            if (j != i) product *= nums[j];
        }
        answer.push_back((int)product);
    }
    return answer;
}
