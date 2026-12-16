vector<int> solve(vector<int>& stack) {
    vector<int> st = stack, held;
    while (!st.empty()) {
        held.push_back(st.back());
        st.pop_back();
    }
    for (int x : held) st.push_back(x);
    return st;
}
