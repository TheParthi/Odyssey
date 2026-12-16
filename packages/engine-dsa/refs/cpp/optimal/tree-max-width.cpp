int solve(TreeNode* tree) {
    long long best = 0;
    deque<pair<TreeNode*, long long>> q;
    q.push_back({tree, 0});
    while (!q.empty()) {
        int size = q.size();
        long long first = q.front().second;
        long long last = q.back().second;
        best = max(best, last - first + 1);
        for (int i = 0; i < size; i++) {
            auto [node, idx] = q.front(); q.pop_front();
            long long pos = idx - first;
            if (node->left) q.push_back({node->left, 2 * pos + 1});
            if (node->right) q.push_back({node->right, 2 * pos + 2});
        }
    }
    return (int)best;
}
