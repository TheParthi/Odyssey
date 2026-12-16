vector<int> solve(TreeNode* tree) {
    TreeNode* lo = tree;
    while (lo->left) lo = lo->left;
    TreeNode* hi = tree;
    while (hi->right) hi = hi->right;
    return {lo->val, hi->val};
}
