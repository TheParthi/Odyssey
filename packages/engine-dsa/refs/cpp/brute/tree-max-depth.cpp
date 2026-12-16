int solve(TreeNode* tree) {
    if (tree == nullptr) return 0;
    int depth = 0;
    queue<TreeNode*> q;
    q.push(tree);
    while (!q.empty()) {
        int size = q.size();
        for (int k = 0; k < size; k++) {
            TreeNode* node = q.front();
            q.pop();
            if (node->left) q.push(node->left);
            if (node->right) q.push(node->right);
        }
        depth++;
    }
    return depth;
}
