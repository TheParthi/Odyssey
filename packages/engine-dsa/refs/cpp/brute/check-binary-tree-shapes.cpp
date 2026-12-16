string solve(int root, vector<int>& left, vector<int>& right) {
    int n = left.size();
    bool full = true;
    for (int u = 0; u < n; u++) {
        if ((left[u] == -1) != (right[u] == -1)) full = false;
    }
    vector<int> depth(n, 0);
    vector<int> order;
    if (n > 0) order.push_back(root);
    for (size_t h = 0; h < order.size(); h++) {
        int u = order[h];
        if (left[u] != -1) { depth[left[u]] = depth[u] + 1; order.push_back(left[u]); }
        if (right[u] != -1) { depth[right[u]] = depth[u] + 1; order.push_back(right[u]); }
    }
    bool sameDepth = true;
    for (int u = 0; u < n; u++) {
        if (left[u] == -1 && right[u] == -1 && depth[u] != depth[order[n - 1]]) sameDepth = false;
    }
    bool gap = false, complete = true;
    for (int h = 0; h < n; h++) {
        int u = order[h];
        for (int c : {left[u], right[u]}) {
            if (c == -1) gap = true;
            else if (gap) complete = false;
        }
    }
    bool perfect = full && sameDepth;
    auto yn = [](bool ok) { return string(ok ? "YES" : "NO"); };
    return yn(full) + " " + yn(complete) + " " + yn(perfect);
}
