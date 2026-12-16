struct BstN { int key; BstN* left = nullptr; BstN* right = nullptr; BstN(int k) : key(k) {} };

static bool bstFind(BstN* node, int k) {
    BstN* cur = node;
    while (cur && cur->key != k) cur = k < cur->key ? cur->left : cur->right;
    return cur != nullptr;
}

static BstN* bstInsert(BstN* node, int k) {
    BstN* fresh = new BstN(k);
    if (!node) return fresh;
    BstN* parent = nullptr;
    BstN* cur = node;
    while (cur) { parent = cur; cur = k < cur->key ? cur->left : cur->right; }
    if (k < parent->key) parent->left = fresh; else parent->right = fresh;
    return node;
}

static BstN* bstRemove(BstN* node, int k) {
    BstN* parent = nullptr;
    BstN* cur = node;
    while (cur->key != k) { parent = cur; cur = k < cur->key ? cur->left : cur->right; }
    if (cur->left && cur->right) {
        BstN* sp = cur;
        BstN* s = cur->right;
        while (s->left) { sp = s; s = s->left; }
        cur->key = s->key;
        parent = sp;
        cur = s;
    }
    BstN* child = cur->left ? cur->left : cur->right;
    if (!parent) return child;
    if (parent->left == cur) parent->left = child; else parent->right = child;
    return node;
}

string solve(vector<int>& keys, vector<vector<int>>& updates) {
    BstN* root = nullptr;
    for (int k : keys) root = bstInsert(root, k);
    vector<string> out;
    for (auto& u : updates) {
        int a = u[0], b = u[1];
        if (!bstFind(root, a)) out.push_back("NOT FOUND");
        else if (a != b && bstFind(root, b)) out.push_back("EXISTS");
        else if (a != b) root = bstInsert(bstRemove(root, a), b);
    }
    string ino = "INORDER: ", pre = "PREORDER: ";
    bool fi = true, fp = true;
    vector<BstN*> stack;
    BstN* node = root;
    while (node || !stack.empty()) {
        while (node) {
            if (!fp) pre += ' ';
            pre += to_string(node->key); fp = false;
            stack.push_back(node);
            node = node->left;
        }
        node = stack.back(); stack.pop_back();
        if (!fi) ino += ' ';
        ino += to_string(node->key); fi = false;
        node = node->right;
    }
    out.push_back(ino);
    out.push_back(pre);
    string res;
    for (size_t i = 0; i < out.size(); i++) { if (i) res += " | "; res += out[i]; }
    return res;
}
