vector<int> solve(vector<Op>& ops) {
    vector<int> st, out;
    for (auto& op : ops) {
        if (op.name == "push") {
            st.push_back(op.x);
        } else if (op.name == "pop") {
            st.pop_back();
        } else if (op.name == "top") {
            out.push_back(st.back());
        } else {
            int mn = st[0];
            for (size_t k = 1; k < st.size(); k++) if (st[k] < mn) mn = st[k];
            out.push_back(mn);
        }
    }
    return out;
}
