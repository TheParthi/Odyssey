static void dfs(TreeNode* node, vector<int>& path, vector<vector<int>>& paths) {
    if (node == nullptr) return;
    path.push_back(node->val);
    if (node->left == nullptr && node->right == nullptr) paths.push_back(path);
    dfs(node->left, path, paths);
    dfs(node->right, path, paths);
    path.pop_back();
}

vector<vector<int>> solve(TreeNode* tree) {
    vector<vector<int>> paths;
    vector<int> path;
    dfs(tree, path, paths);
    return paths;
}
