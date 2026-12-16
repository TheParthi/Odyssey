static void collectLeaves(TreeNode* node, vector<TreeNode*>& leaves) {
    if (!node) return;
    if (!node->left && !node->right) leaves.push_back(node);
    collectLeaves(node->left, leaves);
    collectLeaves(node->right, leaves);
}

static bool findPath(TreeNode* node, TreeNode* leaf, vector<int>& path) {
    if (!node) return false;
    if (node == leaf) { path.push_back(node->val); return true; }
    if (findPath(node->left, leaf, path) || findPath(node->right, leaf, path)) {
        path.insert(path.begin(), node->val);
        return true;
    }
    return false;
}

vector<vector<int>> solve(TreeNode* tree) {
    vector<TreeNode*> leaves;
    collectLeaves(tree, leaves);
    vector<vector<int>> out;
    for (TreeNode* leaf : leaves) {
        vector<int> path;
        findPath(tree, leaf, path);
        out.push_back(path);
    }
    return out;
}
