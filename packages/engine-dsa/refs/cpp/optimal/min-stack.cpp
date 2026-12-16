vector<int> solve(vector<Op>& ops) {
    vector<pair<int, int>> stack;
    vector<int> out;
    for (auto& op : ops) {
        if (op.name == "push") {
            int mn = stack.empty() ? op.x : min(op.x, stack.back().second);
            stack.push_back({op.x, mn});
        } else if (op.name == "pop") {
            stack.pop_back();
        } else if (op.name == "top") {
            out.push_back(stack.back().first);
        } else {
            out.push_back(stack.back().second);
        }
    }
    return out;
}
