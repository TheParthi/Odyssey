static bool allOf(TreeNode* node, const function<bool(int)>& test) {
    if (!node) return true;
    return test(node->val) && allOf(node->left, test) && allOf(node->right, test);
}

static bool checkBst(TreeNode* node) {
    if (!node) return true;
    int v0 = node->val;
    if (!allOf(node->left, [v0](int v) { return v < v0; })) return false;
    if (!allOf(node->right, [v0](int v) { return v > v0; })) return false;
    return checkBst(node->left) && checkBst(node->right);
}

bool solve(TreeNode* tree) {
    return checkBst(tree);
}
