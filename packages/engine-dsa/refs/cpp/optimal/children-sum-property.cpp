bool holds(TreeNode* node) {
    if (node == nullptr) return true;
    if (node->left == nullptr && node->right == nullptr) return true;
    int sum = (node->left ? node->left->val : 0) + (node->right ? node->right->val : 0);
    if (node->val != sum) return false;
    return holds(node->left) && holds(node->right);
}

bool solve(TreeNode* tree) {
    return holds(tree);
}
