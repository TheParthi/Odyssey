vector<int> solve(vector<int>& stack) {
    vector<int> st = stack, tmp;
    while (!st.empty()) {
        int x = st.back(); st.pop_back();
        while (!tmp.empty() && tmp.back() < x) { st.push_back(tmp.back()); tmp.pop_back(); }
        tmp.push_back(x);
    }
    while (!tmp.empty()) { st.push_back(tmp.back()); tmp.pop_back(); }
    return st;
}
