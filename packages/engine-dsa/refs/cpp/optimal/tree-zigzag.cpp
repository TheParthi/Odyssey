vector<vector<int>> solve(TreeNode* tree) {
    vector<vector<int>> levels;
    if (tree == nullptr) return levels;
    queue<TreeNode*> q;
    q.push(tree);
    bool leftToRight = true;
    while (!q.empty()) {
        int size = q.size();
        vector<int> level(size);
        for (int k = 0; k < size; k++) {
            TreeNode* node = q.front(); q.pop();
            level[leftToRight ? k : size - 1 - k] = node->val;
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        levels.push_back(level);
        leftToRight = !leftToRight;
    }
    return levels;
}
