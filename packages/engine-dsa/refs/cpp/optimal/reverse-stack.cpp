static void insertAtBottom(vector<int>& st, int x) {
    if (st.empty()) { st.push_back(x); return; }
    int top = st.back();
    st.pop_back();
    insertAtBottom(st, x);
    st.push_back(top);
}

static void reverseStack(vector<int>& st) {
    if (st.empty()) return;
    int top = st.back();
    st.pop_back();
    reverseStack(st);
    insertAtBottom(st, top);
}

vector<int> solve(vector<int>& stack) {
    vector<int> st = stack;
    reverseStack(st);
    return st;
}
