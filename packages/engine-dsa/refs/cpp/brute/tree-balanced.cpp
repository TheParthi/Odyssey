static int heightOf(TreeNode* node) {
    if (node == nullptr) return 0;
    return 1 + max(heightOf(node->left), heightOf(node->right));
}

static bool balancedAt(TreeNode* node) {
    if (node == nullptr) return true;
    if (abs(heightOf(node->left) - heightOf(node->right)) > 1) return false;
    return balancedAt(node->left) && balancedAt(node->right);
}

bool solve(TreeNode* tree) {
    return balancedAt(tree);
}
