static TreeNode* findParent(TreeNode* cur, TreeNode* target) {
    if (cur == nullptr) return nullptr;
    if (cur->left == target || cur->right == target) return cur;
    TreeNode* found = findParent(cur->left, target);
    return found != nullptr ? found : findParent(cur->right, target);
}

vector<int> solve(TreeNode* root) {
    vector<int> lonely;
    queue<TreeNode*> q;
    q.push(root);
    while (!q.empty()) {
        TreeNode* node = q.front();
        q.pop();
        TreeNode* parent = findParent(root, node);
        if (parent != nullptr && (parent->left == nullptr || parent->right == nullptr)) lonely.push_back(node->val);
        if (node->left != nullptr) q.push(node->left);
        if (node->right != nullptr) q.push(node->right);
    }
    return lonely;
}
