static void collectLetters(TreeNode* node, vector<string>& out) {
    if (node->val == "+") {
        collectLetters(node->left, out);
        collectLetters(node->right, out);
    } else {
        out.push_back(node->val);
    }
}

bool solve(TreeNode* root1, TreeNode* root2) {
    vector<string> a, b;
    collectLetters(root1, a);
    collectLetters(root2, b);
    sort(a.begin(), a.end());
    sort(b.begin(), b.end());
    string sa, sb;
    for (auto& x : a) sa += x;
    for (auto& x : b) sb += x;
    return sa == sb;
}
