vector<int> solve(TreeNode* tree, int key) {
    int floorVal = -1, ceilVal = -1;
    TreeNode* node = tree;
    while (node) {
        if (node->val == key) return {key, key};
        if (node->val < key) {
            floorVal = node->val;
            node = node->right;
        } else {
            ceilVal = node->val;
            node = node->left;
        }
    }
    return {floorVal, ceilVal};
}
