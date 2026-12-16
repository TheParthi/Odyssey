int rob(TreeNode* node) {
    if (node == nullptr) return 0;
    int take = node->val;
    if (node->left != nullptr) take += rob(node->left->left) + rob(node->left->right);
    if (node->right != nullptr) take += rob(node->right->left) + rob(node->right->right);
    int skip = rob(node->left) + rob(node->right);
    return max(take, skip);
}

int solve(TreeNode* root) {
    return rob(root);
}
