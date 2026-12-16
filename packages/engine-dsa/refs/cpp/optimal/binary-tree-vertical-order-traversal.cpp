vector<vector<int>> solve(TreeNode* root) {
    if (root == nullptr) return {};
    unordered_map<int, vector<int>> cols;
    vector<pair<TreeNode*, int>> queue = {{root, 0}};
    size_t head = 0;
    int lo = 0, hi = 0;
    while (head < queue.size()) {
        auto [node, col] = queue[head++];
        cols[col].push_back(node->val);
        lo = min(lo, col); hi = max(hi, col);
        if (node->left != nullptr) queue.push_back({node->left, col - 1});
        if (node->right != nullptr) queue.push_back({node->right, col + 1});
    }
    vector<vector<int>> out;
    for (int c = lo; c <= hi; c++) out.push_back(cols[c]);
    return out;
}
