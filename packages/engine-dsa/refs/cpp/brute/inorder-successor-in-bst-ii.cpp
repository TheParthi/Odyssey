optional<int> solve(TreeNode* node) {
    TreeNode* top = node;
    while (top->parent != nullptr) top = top->parent;
    vector<int> vals;
    vector<TreeNode*> stack;
    TreeNode* cur = top;
    while (cur != nullptr || !stack.empty()) {
        while (cur != nullptr) { stack.push_back(cur); cur = cur->left; }
        cur = stack.back(); stack.pop_back();
        vals.push_back(cur->val);
        cur = cur->right;
    }
    size_t k = find(vals.begin(), vals.end(), node->val) - vals.begin();
    if (k + 1 < vals.size()) return vals[k + 1];
    return nullopt;
}
