int countNodes(TreeNode* t) { return t == nullptr ? 0 : 1 + countNodes(t->left) + countNodes(t->right); }

array<int, 3> camDp(TreeNode* node, int NONE) {
    if (node == nullptr) return {NONE, 0, 0};
    auto l = camDp(node->left, NONE), r = camDp(node->right, NONE);
    int cam = 1 + min({l[0], l[1], l[2]}) + min({r[0], r[1], r[2]});
    int seen = min(l[0] + min(r[0], r[1]), r[0] + min(l[0], l[1]));
    int open = l[1] + r[1];
    return {cam, seen, open};
}

int solve(TreeNode* root) {
    int NONE = countNodes(root) + 1;
    auto top = camDp(root, NONE);
    return min(top[0], top[1]);
}
