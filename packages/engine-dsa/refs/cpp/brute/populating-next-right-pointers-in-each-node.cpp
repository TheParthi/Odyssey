TreeNode* solve(TreeNode* root) {
    if (root == nullptr) return root;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        int size = q.size();
        TreeNode* prev = nullptr;
        for (int k = 0; k < size; k++) {
            TreeNode* node = q.front();
            q.pop();
            if (prev != nullptr) prev->next = node;
            prev = node;
            if (node->left != nullptr) {
                q.push(node->left);
                q.push(node->right);
            }
        }
    }
    return root;
}
