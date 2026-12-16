static void inorder(TreeNode* n, vector<int>& out) {
    if (n == nullptr) return;
    inorder(n->left, out); out.push_back(n->val); inorder(n->right, out);
}

vector<int> solve(TreeNode* root, double target, int k) {
    vector<int> vals;
    inorder(root, vals);
    int lo = 0, hi = (int)vals.size() - 1;
    while (hi - lo + 1 > k) {
        if (fabs(vals[lo] - target) > fabs(vals[hi] - target)) lo++; else hi--;
    }
    return vector<int>(vals.begin() + lo, vals.begin() + hi + 1);
}
