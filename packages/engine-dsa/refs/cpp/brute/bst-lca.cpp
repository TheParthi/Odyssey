static bool pathToNode(TreeNode* node, int x, vector<TreeNode*>& path) {
    if (!node) return false;
    path.push_back(node);
    if (node->val == x) return true;
    if (pathToNode(node->left, x, path) || pathToNode(node->right, x, path)) return true;
    path.pop_back();
    return false;
}

int solve(TreeNode* tree, int p, int q) {
    vector<TreeNode*> a, b;
    pathToNode(tree, p, a);
    pathToNode(tree, q, b);
    size_t i = 0;
    while (i < a.size() && i < b.size() && a[i] == b[i]) i++;
    return a[i - 1]->val;
}
