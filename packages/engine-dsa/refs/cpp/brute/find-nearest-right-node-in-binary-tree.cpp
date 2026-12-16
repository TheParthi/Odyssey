optional<int> solve(TreeNode* root, int u) {
    vector<vector<int>> levels;
    vector<TreeNode*> q = {root};
    while (!q.empty()) {
        vector<int> row;
        vector<TreeNode*> next;
        for (TreeNode* node : q) {
            row.push_back(node->val);
            if (node->left != nullptr) next.push_back(node->left);
            if (node->right != nullptr) next.push_back(node->right);
        }
        levels.push_back(row);
        q = next;
    }
    for (auto& row : levels) {
        auto it = find(row.begin(), row.end(), u);
        if (it != row.end()) {
            if (it + 1 != row.end()) return *(it + 1);
            return nullopt;
        }
    }
    return nullopt;
}
