vector<int> solve(vector<int>& nums, vector<vector<int>>& queries) {
    vector<int> answer;
    for (auto& q : queries) {
        int acc = 0;
        for (int i = q[0] - 1; i <= q[1] - 1; i++) acc ^= nums[i];
        answer.push_back(acc);
    }
    return answer;
}
