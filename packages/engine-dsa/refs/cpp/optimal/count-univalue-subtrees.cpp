static bool uniTree(TreeNode* node, int& count) {
    if (node == nullptr) return true;
    bool left = uniTree(node->left, count);
    bool right = uniTree(node->right, count);
    if (!left || !right) return false;
    if (node->left != nullptr && node->left->val != node->val) return false;
    if (node->right != nullptr && node->right->val != node->val) return false;
    count++;
    return true;
}

int solve(TreeNode* root) {
    int count = 0;
    uniTree(root, count);
    return count;
}
