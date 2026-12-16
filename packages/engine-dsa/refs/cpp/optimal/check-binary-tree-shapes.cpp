string solve(int root, vector<int>& left, vector<int>& right) {
    int n = left.size();
    bool full = true;
    long long maxPos = 0;
    vector<pair<int, long long>> stack;
    if (n != 0) stack.push_back({root, 1});
    while (!stack.empty()) {
        auto [u, p] = stack.back();
        stack.pop_back();
        maxPos = max(maxPos, p);
        if ((left[u] == -1) != (right[u] == -1)) full = false;
        if (left[u] != -1) stack.push_back({left[u], min(2 * p, (long long)n + 1)});
        if (right[u] != -1) stack.push_back({right[u], min(2 * p + 1, (long long)n + 1)});
    }
    bool complete = maxPos == n;
    bool perfect = complete && (n & (n + 1)) == 0;
    return string(full ? "YES" : "NO") + " " + (complete ? "YES" : "NO") + " " + (perfect ? "YES" : "NO");
}
