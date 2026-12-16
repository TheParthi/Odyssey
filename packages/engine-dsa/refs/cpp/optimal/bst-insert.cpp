TreeNode* solve(TreeNode* tree, int val) {
    TreeNode* fresh = new TreeNode(val);
    if (tree == nullptr) return fresh;
    TreeNode* node = tree;
    while (true) {
        if (val < node->val) {
            if (node->left == nullptr) { node->left = fresh; break; }
            node = node->left;
        } else {
            if (node->right == nullptr) { node->right = fresh; break; }
            node = node->right;
        }
    }
    return tree;
}
