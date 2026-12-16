bool solve(TreeNode* root, int targetSum) {
    vector<vector<int>> paths;
    vector<int> path;
    function<void(TreeNode*)> walk = [&](TreeNode* node) {
        if (node == nullptr) return;
        path.push_back(node->val);
        if (node->left == nullptr && node->right == nullptr) paths.push_back(path);
        walk(node->left);
        walk(node->right);
        path.pop_back();
    };
    walk(root);
    for (auto& p : paths) {
        long long sum = 0;
        for (int x : p) sum += x;
        if (sum == targetSum) return true;
    }
    return false;
}
