bool solve(vector<int>& preorder) {
    vector<int> stack;
    long long low = LLONG_MIN;
    for (int x : preorder) {
        if (x < low) return false;
        while (!stack.empty() && stack.back() < x) { low = stack.back(); stack.pop_back(); }
        stack.push_back(x);
    }
    return true;
}
