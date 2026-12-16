static int precOf(char c) { return c == '+' || c == '-' ? 1 : 2; }

static void applyOp(vector<TreeNode*>& nodes, vector<char>& ops) {
    char op = ops.back(); ops.pop_back();
    TreeNode* r = nodes.back(); nodes.pop_back();
    TreeNode* l = nodes.back(); nodes.pop_back();
    TreeNode* t = new TreeNode(string(1, op));
    t->left = l; t->right = r;
    nodes.push_back(t);
}

TreeNode* solve(string& s) {
    vector<TreeNode*> nodes;
    vector<char> ops;
    for (char c : s) {
        if (c >= '0' && c <= '9') nodes.push_back(new TreeNode(string(1, c)));
        else if (c == '(') ops.push_back(c);
        else if (c == ')') { while (ops.back() != '(') applyOp(nodes, ops); ops.pop_back(); }
        else {
            while (!ops.empty() && ops.back() != '(' && precOf(ops.back()) >= precOf(c)) applyOp(nodes, ops);
            ops.push_back(c);
        }
    }
    while (!ops.empty()) applyOp(nodes, ops);
    return nodes.empty() ? nullptr : nodes[0];
}
