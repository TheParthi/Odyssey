static void inorderCollect(TreeNode* node, vector<TreeNode*>& order) {
    if (node == nullptr) return;
    inorderCollect(node->left, order);
    order.push_back(node);
    inorderCollect(node->right, order);
}

Result solve(TreeNode* root) {
    vector<TreeNode*> order;
    inorderCollect(root, order);
    Result r;
    if (order.empty()) return r;
    int n = order.size();
    for (int k = 0; k < n; k++) {
        order[k]->left = k > 0 ? order[k - 1] : nullptr;
        order[k]->right = k + 1 < n ? order[k + 1] : nullptr;
    }
    TreeNode* cur = order[0];
    TreeNode* tail = nullptr;
    while (cur != nullptr) { r.forward.push_back(cur->val); tail = cur; cur = cur->right; }
    while (tail != nullptr) { r.backward.push_back(tail->val); tail = tail->left; }
    return r;
}
