int height(TreeNode* node) {
    return node ? 1 + max(height(node->left), height(node->right)) : 0;
}

void collect(TreeNode* node, int depth, vector<int>& level) {
    if (!node) return;
    if (depth == 0) { level.push_back(node->val); return; }
    collect(node->left, depth - 1, level);
    collect(node->right, depth - 1, level);
}

vector<vector<int>> solve(TreeNode* root) {
    vector<vector<int>> levels;
    int h = height(root);
    for (int d = 0; d < h; d++) {
        vector<int> level;
        collect(root, d, level);
        levels.push_back(level);
    }
    return levels;
}
