static bool walkPath(TreeNode* node, vector<int>& arr, int i) {
    if (node == nullptr || node->val != arr[i]) return false;
    if (i == (int)arr.size() - 1) return node->left == nullptr && node->right == nullptr;
    return walkPath(node->left, arr, i + 1) || walkPath(node->right, arr, i + 1);
}

bool solve(TreeNode* root, vector<int>& arr) {
    return walkPath(root, arr, 0);
}
