TreeNode* solve(TreeNode* tree, int val) {
    TreeNode* node = tree;
    while (node && node->val != val) {
        node = val < node->val ? node->left : node->right;
    }
    return node;
}
