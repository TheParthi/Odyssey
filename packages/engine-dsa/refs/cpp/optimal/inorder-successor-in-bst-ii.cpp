optional<int> solve(TreeNode* node) {
    TreeNode* cur = node;
    if (cur->right != nullptr) {
        cur = cur->right;
        while (cur->left != nullptr) cur = cur->left;
        return cur->val;
    }
    while (cur->parent != nullptr && cur->parent->right == cur) cur = cur->parent;
    if (cur->parent == nullptr) return nullopt;
    return cur->parent->val;
}
