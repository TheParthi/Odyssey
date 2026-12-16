static void inorderVals(TreeNode* node, vector<int>& vals) {
    if (node == nullptr) return;
    inorderVals(node->left, vals);
    vals.push_back(node->val);
    inorderVals(node->right, vals);
}

int solve(TreeNode* root, double target) {
    vector<int> vals;
    inorderVals(root, vals);
    int best = vals[0];
    for (size_t i = 1; i < vals.size(); i++) {
        if (fabs(vals[i] - target) < fabs(best - target)) best = vals[i];
    }
    return best;
}
