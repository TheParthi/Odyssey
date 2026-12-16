static TreeNode* copyShape(TreeNode* node) {
    if (node == nullptr) return nullptr;
    TreeNode* t = new TreeNode(node->val);
    t->left = copyShape(node->left);
    t->right = copyShape(node->right);
    t->random = nullptr;
    return t;
}

static TreeNode* findTwin(TreeNode* node, TreeNode* twin, TreeNode* target) {
    if (node == nullptr) return nullptr;
    if (node == target) return twin;
    TreeNode* hit = findTwin(node->left, twin->left, target);
    if (hit != nullptr) return hit;
    return findTwin(node->right, twin->right, target);
}

static void linkRandom(TreeNode* node, TreeNode* twin, TreeNode* root, TreeNode* copy) {
    if (node == nullptr) return;
    if (node->random != nullptr) twin->random = findTwin(root, copy, node->random);
    linkRandom(node->left, twin->left, root, copy);
    linkRandom(node->right, twin->right, root, copy);
}

vector<vector<int>> solve(TreeNode* root) {
    TreeNode* copy = copyShape(root);
    linkRandom(root, copy, root, copy);
    vector<TreeNode*> order;
    unordered_map<TreeNode*, int> idx;
    if (copy != nullptr) order.push_back(copy);
    for (size_t k = 0; k < order.size(); k++) {
        TreeNode* n = order[k];
        idx[n] = k;
        if (n->left) order.push_back(n->left);
        if (n->right) order.push_back(n->right);
    }
    auto at = [&](TreeNode* p) { if (p == nullptr) return -1; auto it = idx.find(p); return it == idx.end() ? -1 : it->second; };
    vector<vector<int>> out;
    for (TreeNode* n : order) out.push_back({n->val, at(n->left), at(n->right), at(n->random)});
    return out;
}
