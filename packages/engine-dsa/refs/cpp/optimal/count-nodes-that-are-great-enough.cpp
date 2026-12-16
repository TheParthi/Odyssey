static vector<int> smallest(TreeNode* node, int k, int& count) {
    if (node == nullptr) return {};
    vector<int> keep = smallest(node->left, k, count);
    vector<int> right = smallest(node->right, k, count);
    keep.insert(keep.end(), right.begin(), right.end());
    keep.push_back(node->val);
    sort(keep.begin(), keep.end());
    if ((int)keep.size() > k) keep.resize(k);
    if ((int)keep.size() == k && keep[k - 1] < node->val) count++;
    return keep;
}

int solve(TreeNode* root, int k) {
    int count = 0;
    smallest(root, k, count);
    return count;
}
