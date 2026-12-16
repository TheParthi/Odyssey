vector<int> solve(vector<int>& temperatures) {
    int n = temperatures.size();
    vector<int> wait(n, 0), st;
    for (int i = 0; i < n; i++) {
        while (!st.empty() && temperatures[st.back()] < temperatures[i]) {
            int top = st.back(); st.pop_back();
            wait[top] = i - top;
        }
        st.push_back(i);
    }
    return wait;
}
