void insertSorted(vector<int>& st, int x) {
    if (st.empty() || st.back() <= x) {
        st.push_back(x);
        return;
    }
    int top = st.back();
    st.pop_back();
    insertSorted(st, x);
    st.push_back(top);
}

void sortStack(vector<int>& st) {
    if (st.empty()) return;
    int x = st.back();
    st.pop_back();
    sortStack(st);
    insertSorted(st, x);
}

vector<int> solve(vector<int>& stack) {
    vector<int> st = stack;
    sortStack(st);
    return st;
}
