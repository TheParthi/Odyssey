vector<vector<int>> solve(TreeNode* tree) {
    vector<vector<int>> levels;
    if (tree == nullptr) return levels;
    queue<TreeNode*> q;
    q.push(tree);
    while (!q.empty()) {
        int size = q.size();
        vector<int> level;
        for (int k = 0; k < size; k++) {
            TreeNode* node = q.front();
            q.pop();
            level.push_back(node->val);
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        levels.push_back(level);
    }
    for (size_t d = 1; d < levels.size(); d += 2) reverse(levels[d].begin(), levels[d].end());
    return levels;
}
