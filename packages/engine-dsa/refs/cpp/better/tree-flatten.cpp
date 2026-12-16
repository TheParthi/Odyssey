static void flatB(TreeNode* node, TreeNode*& prev) {
    if (!node) return;
    flatB(node->right, prev);
    flatB(node->left, prev);
    node->right = prev;
    node->left = nullptr;
    prev = node;
}

TreeNode* solve(TreeNode* tree) {
    TreeNode* prev = nullptr;
    flatB(tree, prev);
    return tree;
}
