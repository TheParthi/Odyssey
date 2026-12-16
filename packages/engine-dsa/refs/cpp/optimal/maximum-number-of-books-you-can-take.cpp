int solve(vector<int>& books) {
    int n = books.size();
    vector<long long> dp(n, 0);
    vector<int> st;
    long long best = 0;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && (long long)books[st.back()] - st.back() >= (long long)books[i] - i) st.pop_back();
        int p = st.empty() ? -1 : st.back();
        long long cnt = p == -1 ? min(books[i], i + 1) : i - p;
        dp[i] = (2LL * books[i] - cnt + 1) * cnt / 2;
        if (p != -1) dp[i] += dp[p];
        st.push_back(i);
        best = max(best, dp[i]);
    }
    return (int)best;
}
