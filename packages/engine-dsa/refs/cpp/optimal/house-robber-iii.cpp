static pair<int, int> hr3(TreeNode* n) {
    if (!n) return {0, 0};
    auto l = hr3(n->left), r = hr3(n->right);
    return {n->val + l.second + r.second, max(l.first, l.second) + max(r.first, r.second)};
}
int solve(TreeNode* root) { auto p = hr3(root); return max(p.first, p.second); }
