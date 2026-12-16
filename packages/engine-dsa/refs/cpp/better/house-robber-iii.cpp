unordered_map<TreeNode*, int> memo_;

int rob(TreeNode* node) {
    if (node == nullptr) return 0;
    auto it = memo_.find(node);
    if (it != memo_.end()) return it->second;
    int take = node->val;
    if (node->left != nullptr) take += rob(node->left->left) + rob(node->left->right);
    if (node->right != nullptr) take += rob(node->right->left) + rob(node->right->right);
    int skip = rob(node->left) + rob(node->right);
    int best = max(take, skip);
    memo_[node] = best;
    return best;
}

int solve(TreeNode* root) {
    memo_.clear();
    return rob(root);
}
