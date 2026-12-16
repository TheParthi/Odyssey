static bool pairUp(TreeNode* a, TreeNode* b) {
    if (!a || !b) return a == b;
    if (a->val != b->val) return false;
    return pairUp(a->left, b->right) && pairUp(a->right, b->left);
}

bool solve(TreeNode* tree) {
    return !tree || pairUp(tree->left, tree->right);
}
