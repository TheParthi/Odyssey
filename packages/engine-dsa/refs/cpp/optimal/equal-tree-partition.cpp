static long long sumUp(TreeNode* node, vector<long long>& sums) {
    if (node == nullptr) return 0;
    long long s = node->val + sumUp(node->left, sums) + sumUp(node->right, sums);
    sums.push_back(s);
    return s;
}

bool solve(TreeNode* root) {
    vector<long long> sums;
    long long whole = sumUp(root, sums);
    sums.pop_back();
    if (whole % 2 != 0) return false;
    return find(sums.begin(), sums.end(), whole / 2) != sums.end();
}
