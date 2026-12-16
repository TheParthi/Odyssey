static void collectVals(TreeNode* node, vector<int>& out) {
    if (node == nullptr) return;
    out.push_back(node->val);
    collectVals(node->left, out);
    collectVals(node->right, out);
}

bool solve(TreeNode* root1, TreeNode* root2, int target) {
    vector<int> a, b;
    collectVals(root1, a);
    collectVals(root2, b);
    for (size_t i = 0; i < a.size(); i++)
        for (size_t j = 0; j < b.size(); j++)
            if ((long long)a[i] + b[j] == target) return true;
    return false;
}
