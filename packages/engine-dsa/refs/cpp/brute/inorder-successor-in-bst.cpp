static void inorderVals(TreeNode* node, vector<int>& order) {
    if (node == nullptr) return;
    inorderVals(node->left, order);
    order.push_back(node->val);
    inorderVals(node->right, order);
}

optional<int> solve(TreeNode* root, int p) {
    vector<int> order;
    inorderVals(root, order);
    size_t i = 0;
    for (i = 0; i < order.size(); i++) if (order[i] == p) break;
    if (i + 1 < order.size()) return order[i + 1];
    return nullopt;
}
