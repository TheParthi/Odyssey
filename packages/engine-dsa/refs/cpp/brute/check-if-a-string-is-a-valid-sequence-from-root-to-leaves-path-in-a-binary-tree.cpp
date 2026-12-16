static void collectPaths(TreeNode* node, vector<int>& path, vector<vector<int>>& paths) {
    if (node == nullptr) return;
    path.push_back(node->val);
    if (node->left == nullptr && node->right == nullptr) paths.push_back(path);
    collectPaths(node->left, path, paths);
    collectPaths(node->right, path, paths);
    path.pop_back();
}

bool solve(TreeNode* root, vector<int>& arr) {
    vector<vector<int>> paths;
    vector<int> path;
    collectPaths(root, path, paths);
    for (const auto& p : paths) {
        if (p == arr) return true;
    }
    return false;
}
