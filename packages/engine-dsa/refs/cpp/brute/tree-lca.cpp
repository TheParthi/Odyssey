static bool pathTo(TreeNode* node, int target, vector<int>& path) {
    if (!node) return false;
    path.push_back(node->val);
    if (node->val == target) return true;
    if (pathTo(node->left, target, path) || pathTo(node->right, target, path)) return true;
    path.pop_back();
    return false;
}

int solve(TreeNode* tree, int p, int q) {
    vector<int> a, b;
    pathTo(tree, p, a);
    pathTo(tree, q, b);
    size_t i = 0;
    while (i < a.size() && i < b.size() && a[i] == b[i]) i++;
    return a[i - 1];
}
