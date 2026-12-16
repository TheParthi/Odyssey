vector<int> solve(vector<int>& nums) {
    int n = nums.size();
    vector<long long> left(n, 1), right(n, 1);
    for (int i = 1; i < n; i++) left[i] = left[i - 1] * nums[i - 1];
    for (int i = n - 2; i >= 0; i--) right[i] = right[i + 1] * nums[i + 1];
    vector<int> answer;
    for (int i = 0; i < n; i++) answer.push_back((int)(left[i] * right[i]));
    return answer;
}
