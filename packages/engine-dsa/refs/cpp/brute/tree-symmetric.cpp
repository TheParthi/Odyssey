static TreeNode* mirrorOf(TreeNode* node) {
    if (node == nullptr) return nullptr;
    return new TreeNode(node->val, mirrorOf(node->right), mirrorOf(node->left));
}

static bool sameTree(TreeNode* a, TreeNode* b) {
    if (a == nullptr || b == nullptr) return a == b;
    if (a->val != b->val) return false;
    return sameTree(a->left, b->left) && sameTree(a->right, b->right);
}

bool solve(TreeNode* tree) {
    return sameTree(tree, mirrorOf(tree));
}
