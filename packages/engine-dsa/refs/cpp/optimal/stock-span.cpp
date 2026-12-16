vector<int> solve(vector<int>& prices) {
    int n = prices.size();
    vector<int> span(n), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && prices[st.back()] <= prices[i]) st.pop_back();
        span[i] = st.empty() ? i + 1 : i - st.back();
        st.push_back(i);
    }
    return span;
}
