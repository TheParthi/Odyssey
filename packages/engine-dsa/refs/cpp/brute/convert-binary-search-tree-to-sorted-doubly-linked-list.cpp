static void inorderNodes(TreeNode* node, vector<TreeNode*>& order) {
    if (node == nullptr) return;
    inorderNodes(node->left, order);
    order.push_back(node);
    inorderNodes(node->right, order);
}

Result solve(TreeNode* root) {
    vector<TreeNode*> order;
    inorderNodes(root, order);
    Result res;
    int n = order.size();
    if (n == 0) return res;
    for (int k = 0; k < n; k++) {
        order[k]->right = order[(k + 1) % n];
        order[k]->left = order[(k + n - 1) % n];
    }
    TreeNode* head = order[0];
    TreeNode* cur = head;
    res.forward.push_back(cur->val);
    cur = cur->right;
    while (cur != head) { res.forward.push_back(cur->val); cur = cur->right; }
    cur = head->left;
    for (size_t k = 0; k < res.forward.size(); k++) { res.backward.push_back(cur->val); cur = cur->left; }
    return res;
}
