static void walkRec(TreeNode* node, vector<TreeNode*>& order) {
    if (!node) return;
    walkRec(node->left, order);
    order.push_back(node);
    walkRec(node->right, order);
}

TreeNode* solve(TreeNode* tree) {
    vector<TreeNode*> order;
    walkRec(tree, order);
    vector<int> sorted;
    for (TreeNode* n : order) sorted.push_back(n->val);
    sort(sorted.begin(), sorted.end());
    for (size_t j = 0; j < order.size(); j++) order[j]->val = sorted[j];
    return tree;
}
