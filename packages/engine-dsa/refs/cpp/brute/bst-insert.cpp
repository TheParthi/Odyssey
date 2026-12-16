static TreeNode* insertBst(TreeNode* node, int val) {
    if (!node) return new TreeNode(val);
    if (val < node->val) node->left = insertBst(node->left, val);
    else node->right = insertBst(node->right, val);
    return node;
}

TreeNode* solve(TreeNode* tree, int val) {
    return insertBst(tree, val);
}
