static TreeNode* lca(TreeNode* node, int p, int q) {
    if (node == nullptr || node->val == p || node->val == q) return node;
    TreeNode* left = lca(node->left, p, q);
    TreeNode* right = lca(node->right, p, q);
    if (left && right) return node;
    return left ? left : right;
}

int solve(TreeNode* tree, int p, int q) {
    return lca(tree, p, q)->val;
}
