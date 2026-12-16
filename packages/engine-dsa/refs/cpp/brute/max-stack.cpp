class MaxStackScan {
    vector<int> st;

public:
    void push(int x) { st.push_back(x); }

    int pop() {
        int x = st.back();
        st.pop_back();
        return x;
    }

    int top() { return st.back(); }

    int peekMax() { return *max_element(st.begin(), st.end()); }

    int popMax() {
        int at = (int)st.size() - 1;
        for (int i = (int)st.size() - 2; i >= 0; i--)
            if (st[i] > st[at]) at = i;
        int x = st[at];
        st.erase(st.begin() + at);
        return x;
    }
};

vector<optional<int>> solve(vector<Op>& ops) {
    MaxStackScan ms;
    vector<optional<int>> out;
    for (auto& o : ops) {
        if (o.op == "push") {
            ms.push(o.a1);
            out.push_back(nullopt);
        } else if (o.op == "pop") out.push_back(ms.pop());
        else if (o.op == "top") out.push_back(ms.top());
        else if (o.op == "peekMax") out.push_back(ms.peekMax());
        else out.push_back(ms.popMax());
    }
    return out;
}
