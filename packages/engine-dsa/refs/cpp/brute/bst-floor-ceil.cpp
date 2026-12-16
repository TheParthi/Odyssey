static void walkFC(TreeNode* node, vector<int>& vals) {
    if (!node) return;
    walkFC(node->left, vals);
    vals.push_back(node->val);
    walkFC(node->right, vals);
}

vector<int> solve(TreeNode* tree, int key) {
    vector<int> vals;
    walkFC(tree, vals);
    int floor = -1, ceil = -1;
    for (int v : vals) {
        if (v <= key) floor = v;
        if (v >= key && ceil == -1) ceil = v;
    }
    return {floor, ceil};
}
