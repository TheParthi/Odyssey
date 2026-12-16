static Node* cloneTree(Node* node, unordered_set<Node*>& originals) {
    if (node == nullptr) return nullptr;
    originals.insert(node);
    Node* copy = new Node(node->val);
    for (Node* c : node->children) copy->children.push_back(cloneTree(c, originals));
    return copy;
}

Result solve(Node* root) {
    unordered_set<Node*> originals;
    Node* fresh = cloneTree(root, originals);
    vector<optional<int>> serial;
    bool shared = false;
    if (fresh != nullptr) {
        serial.push_back(fresh->val);
        serial.push_back(nullopt);
        vector<Node*> again{fresh};
        for (size_t h = 0; h < again.size(); h++) {
            Node* cur = again[h];
            shared = shared || originals.count(cur);
            for (Node* kid : cur->children) { serial.push_back(kid->val); again.push_back(kid); }
            serial.push_back(nullopt);
        }
    }
    while (!serial.empty() && !serial.back().has_value()) serial.pop_back();
    Result r;
    r.serial = serial;
    r.deepCopy = !shared;
    return r;
}
