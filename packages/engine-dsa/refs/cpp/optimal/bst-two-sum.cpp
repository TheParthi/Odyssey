static void pushSide(vector<TreeNode*>& stack, TreeNode* node, bool left) {
    while (node) {
        stack.push_back(node);
        node = left ? node->left : node->right;
    }
}

static TreeNode* stepSide(vector<TreeNode*>& stack, bool left) {
    TreeNode* node = stack.back();
    stack.pop_back();
    pushSide(stack, left ? node->right : node->left, left);
    return node;
}

bool solve(TreeNode* tree, int k) {
    vector<TreeNode*> low, high;
    pushSide(low, tree, true);
    pushSide(high, tree, false);
    TreeNode* a = stepSide(low, true);
    TreeNode* b = stepSide(high, false);
    while (a->val < b->val) {
        long long sum = (long long)a->val + b->val;
        if (sum == k) return true;
        if (sum < k) a = stepSide(low, true);
        else b = stepSide(high, false);
    }
    return false;
}
