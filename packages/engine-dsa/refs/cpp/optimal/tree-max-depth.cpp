int solve(TreeNode* tree) {
    if (!tree) return 0;
    return 1 + max(solve(tree->left), solve(tree->right));
}
