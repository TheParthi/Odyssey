static bool walkTS(TreeNode* node, long long K, unordered_set<long long>& seen) {
    if (!node) return false;
    if (seen.count(K - node->val)) return true;
    seen.insert(node->val);
    return walkTS(node->left, K, seen) || walkTS(node->right, K, seen);
}

bool solve(TreeNode* tree, int k) {
    unordered_set<long long> seen;
    return walkTS(tree, k, seen);
}
