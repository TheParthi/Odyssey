bool solve(vector<vector<int>>& nodes) {
    vector<int> stack;
    for (auto& nd : nodes) {
        int id = nd[0], parent = nd[1];
        while (!stack.empty() && stack.back() != parent) stack.pop_back();
        if (stack.empty() && parent != -1) return false;
        stack.push_back(id);
    }
    return true;
}
