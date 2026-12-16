vector<int> solve(TreeNode* root, double target, int k) {
    vector<int> vals;
    vector<TreeNode*> stack;
    if (root != nullptr) stack.push_back(root);
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        vals.push_back(node->val);
        if (node->left) stack.push_back(node->left);
        if (node->right) stack.push_back(node->right);
    }
    sort(vals.begin(), vals.end(), [&](int a, int b) {
        double da = fabs(a - target), db = fabs(b - target);
        if (da != db) return da < db;
        return a < b;
    });
    vector<int> pick(vals.begin(), vals.begin() + min((size_t)k, vals.size()));
    sort(pick.begin(), pick.end());
    return pick;
}
