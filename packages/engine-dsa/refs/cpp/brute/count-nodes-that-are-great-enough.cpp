static void collectVals(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    out.push_back(node->val);
    collectVals(node->left, out);
    collectVals(node->right, out);
}

int solve(TreeNode* root, int k) {
    int count = 0;
    vector<TreeNode*> stack;
    if (root != nullptr) stack.push_back(root);
    while (!stack.empty()) {
        TreeNode* node = stack.back(); stack.pop_back();
        vector<int> values;
        collectVals(node, values);
        int smaller = 0;
        for (int x : values) if (x < node->val) smaller++;
        if (smaller >= k) count++;
        if (node->left) stack.push_back(node->left);
        if (node->right) stack.push_back(node->right);
    }
    return count;
}
