vector<int> solve(TreeNode* tree) {
    vector<int> out;
    if (tree == nullptr) return out;
    unordered_map<int, int> view;
    int minCol = 0, maxCol = 0;
    queue<pair<TreeNode*, int>> q;
    q.push({tree, 0});
    while (!q.empty()) {
        auto [node, col] = q.front(); q.pop();
        view.emplace(col, node->val);
        minCol = min(minCol, col);
        maxCol = max(maxCol, col);
        if (node->left) q.push({node->left, col - 1});
        if (node->right) q.push({node->right, col + 1});
    }
    for (int c = minCol; c <= maxCol; c++) out.push_back(view[c]);
    return out;
}
