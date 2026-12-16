bool solve(TreeNode* tree) {
    if (tree == nullptr) return true;
    queue<TreeNode*> q;
    q.push(tree);
    while (!q.empty()) {
        TreeNode* node = q.front();
        q.pop();
        if (!node->left && !node->right) continue;
        long long sum = (long long)(node->left ? node->left->val : 0) + (node->right ? node->right->val : 0);
        if (node->val != sum) return false;
        if (node->left) q.push(node->left);
        if (node->right) q.push(node->right);
    }
    return true;
}
