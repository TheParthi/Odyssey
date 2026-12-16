static void walkGreat(TreeNode* node, long long pathSum, long long great, long long& best) {
    if (great > best) best = great;
    if (node->left != nullptr) walkGreat(node->left, pathSum + node->left->val, great + pathSum + node->left->val, best);
    if (node->right != nullptr) walkGreat(node->right, pathSum + node->right->val, great + pathSum + node->right->val, best);
}

int solve(TreeNode* root) {
    long long best = root->val;
    walkGreat(root, root->val, root->val, best);
    return (int)best;
}
