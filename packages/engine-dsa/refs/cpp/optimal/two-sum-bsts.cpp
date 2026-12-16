static void inorder(TreeNode* n, vector<int>& out) {
    if (n == nullptr) return;
    inorder(n->left, out); out.push_back(n->val); inorder(n->right, out);
}

bool solve(TreeNode* root1, TreeNode* root2, int target) {
    vector<int> a, b;
    inorder(root1, a); inorder(root2, b);
    int i = 0, j = (int)b.size() - 1;
    while (i < (int)a.size() && j >= 0) {
        long long s = (long long)a[i] + b[j];
        if (s == target) return true;
        if (s < target) i++; else j--;
    }
    return false;
}
