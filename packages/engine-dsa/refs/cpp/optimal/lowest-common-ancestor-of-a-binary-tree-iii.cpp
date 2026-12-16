int solve(TreeNode* p, TreeNode* q) {
    TreeNode* a = p;
    TreeNode* b = q;
    while (a != b) {
        a = a->parent == nullptr ? q : a->parent;
        b = b->parent == nullptr ? p : b->parent;
    }
    return a->val;
}
