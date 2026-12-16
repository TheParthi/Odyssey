static void walkSP(TreeNode* node, vector<int>& vals) {
    if (!node) return;
    walkSP(node->left, vals);
    vals.push_back(node->val);
    walkSP(node->right, vals);
}

vector<int> solve(TreeNode* tree, int key) {
    vector<int> vals;
    walkSP(tree, vals);
    int n = vals.size();
    int at = -1;
    for (int i = 0; i < n; i++) if (vals[i] == key) { at = i; break; }
    int pred = at > 0 ? vals[at - 1] : -1;
    int succ = at < n - 1 ? vals[at + 1] : -1;
    return {pred, succ};
}
