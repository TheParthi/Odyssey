struct BNode {
    int key;
    BNode* left = nullptr;
    BNode* right = nullptr;
};

BNode* bstInsert(BNode* node, int k) {
    if (!node) return new BNode{k};
    if (k < node->key) node->left = bstInsert(node->left, k);
    else node->right = bstInsert(node->right, k);
    return node;
}

bool bstHas(BNode* node, int k) {
    if (!node) return false;
    return node->key == k || bstHas(node->left, k) || bstHas(node->right, k);
}

BNode* bstRemove(BNode* node, int k) {
    if (k < node->key) node->left = bstRemove(node->left, k);
    else if (k > node->key) node->right = bstRemove(node->right, k);
    else if (!node->left) { BNode* r = node->right; delete node; return r; }
    else if (!node->right) { BNode* l = node->left; delete node; return l; }
    else {
        BNode* s = node->right;
        while (s->left) s = s->left;
        node->key = s->key;
        node->right = bstRemove(node->right, s->key);
    }
    return node;
}

void bstWalk(BNode* node, bool pre, vector<string>& acc) {
    if (!node) return;
    if (pre) acc.push_back(to_string(node->key));
    bstWalk(node->left, pre, acc);
    if (!pre) acc.push_back(to_string(node->key));
    bstWalk(node->right, pre, acc);
}

string joinWith(const vector<string>& parts, const string& sep) {
    string s;
    for (size_t i = 0; i < parts.size(); i++) { if (i) s += sep; s += parts[i]; }
    return s;
}

string solve(vector<int>& keys, vector<vector<int>>& updates) {
    BNode* root = nullptr;
    for (int k : keys) root = bstInsert(root, k);
    vector<string> out;
    for (auto& u : updates) {
        int a = u[0], b = u[1];
        if (!bstHas(root, a)) out.push_back("NOT FOUND");
        else if (a != b && bstHas(root, b)) out.push_back("EXISTS");
        else if (a != b) root = bstInsert(bstRemove(root, a), b);
    }
    vector<string> in, pre;
    bstWalk(root, false, in);
    bstWalk(root, true, pre);
    out.push_back("INORDER: " + joinWith(in, " "));
    out.push_back("PREORDER: " + joinWith(pre, " "));
    return joinWith(out, " | ");
}
