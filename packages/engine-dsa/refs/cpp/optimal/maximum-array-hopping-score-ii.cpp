int solve(vector<int>& nums) {
    vector<int> st;
    for (int i = 1; i < (int)nums.size(); i++) {
        while (!st.empty() && nums[st.back()] <= nums[i]) st.pop_back();
        st.push_back(i);
    }
    long long score = 0;
    int from = 0;
    for (int to : st) {
        score += (long long)(to - from) * nums[to];
        from = to;
    }
    return (int)score;
}
