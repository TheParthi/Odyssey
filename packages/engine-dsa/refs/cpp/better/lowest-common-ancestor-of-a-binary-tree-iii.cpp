int solve(TreeNode* p, TreeNode* q) {
    unordered_set<int> seen;
    for (TreeNode* a = p; a != nullptr; a = a->parent) seen.insert(a->val);
    TreeNode* b = q;
    while (!seen.count(b->val)) b = b->parent;
    return b->val;
}
