static void specialDfs(TreeNode* node, int depth, int& height) {
    height = max(height, depth);
    if (node->left != nullptr && node->left->right != node) specialDfs(node->left, depth + 1, height);
    if (node->right != nullptr && node->right->left != node) specialDfs(node->right, depth + 1, height);
}

int solve(TreeNode* root) {
    int height = 0;
    specialDfs(root, 0, height);
    return height;
}
