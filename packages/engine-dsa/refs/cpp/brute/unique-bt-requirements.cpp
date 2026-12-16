struct UNode {
    int val;
    UNode* left = nullptr;
    UNode* right = nullptr;
    UNode(int v) : val(v) {}
};

static void walkU(UNode* node, int kind, vector<int>& out) {
    if (!node) return;
    if (kind == 1) out.push_back(node->val);
    walkU(node->left, kind, out);
    if (kind == 2) out.push_back(node->val);
    walkU(node->right, kind, out);
    if (kind == 3) out.push_back(node->val);
}

bool solve(int a, int b) {
    set<pair<vector<int>, vector<int>>> seen;
    for (int top = 1; top <= 2; top++) {
        for (int side = 0; side < 2; side++) {
            UNode root(top);
            UNode child(3 - top);
            if (side == 0) root.left = &child;
            else root.right = &child;
            vector<int> x, y;
            walkU(&root, a, x);
            walkU(&root, b, y);
            if (!seen.insert({x, y}).second) return false;
        }
    }
    return true;
}
