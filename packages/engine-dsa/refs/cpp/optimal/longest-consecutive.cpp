int solve(vector<int>& nums) {
    unordered_set<long long> st(nums.begin(), nums.end());
    int best = 0;
    for (long long x : st) {
        if (st.count(x - 1)) continue;
        int len = 1;
        while (st.count(x + len)) len++;
        best = max(best, len);
    }
    return best;
}
