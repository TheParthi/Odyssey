void inorderVals(TreeNode* node, vector<int>& vals) {
    if (!node) return;
    inorderVals(node->left, vals);
    vals.push_back(node->val);
    inorderVals(node->right, vals);
}

int solve(TreeNode* root) {
    vector<int> vals;
    inorderVals(root, vals);
    int best = INT_MAX;
    for (size_t i = 1; i < vals.size(); i++) best = min(best, vals[i] - vals[i - 1]);
    return best;
}
