static TreeNode* findAny(TreeNode* node, int val) {
    if (!node) return nullptr;
    if (node->val == val) return node;
    TreeNode* left = findAny(node->left, val);
    if (left) return left;
    return findAny(node->right, val);
}

TreeNode* solve(TreeNode* tree, int val) {
    return findAny(tree, val);
}
