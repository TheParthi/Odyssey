vector<double> solve(vector<Op>& ops) {
    priority_queue<int> low;
    priority_queue<int, vector<int>, greater<int>> high;
    vector<double> out;
    for (auto& op : ops) {
        if (op.type == "add") {
            low.push(*op.value);
            high.push(low.top()); low.pop();
            if (high.size() > low.size()) { low.push(high.top()); high.pop(); }
        } else if (low.size() > high.size()) {
            out.push_back(low.top());
        } else {
            out.push_back(((double)low.top() + high.top()) / 2);
        }
    }
    return out;
}
