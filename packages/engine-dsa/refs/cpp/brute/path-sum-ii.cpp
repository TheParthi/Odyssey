vector<vector<int>> solve(TreeNode* root, int targetSum) {
    vector<vector<int>> all;
    vector<int> path;
    function<void(TreeNode*)> walk = [&](TreeNode* node) {
        if (node == nullptr) return;
        path.push_back(node->val);
        if (node->left == nullptr && node->right == nullptr) all.push_back(path);
        walk(node->left);
        walk(node->right);
        path.pop_back();
    };
    walk(root);
    vector<vector<int>> found;
    for (auto& p : all) {
        long long sum = 0;
        for (int x : p) sum += x;
        if (sum == targetSum) found.push_back(p);
    }
    return found;
}
