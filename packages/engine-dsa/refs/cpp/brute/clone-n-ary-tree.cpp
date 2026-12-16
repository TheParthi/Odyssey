Result solve(Node* root) {
    set<Node*> originals;
    vector<optional<int>> list;
    if (root != nullptr) {
        list.push_back(root->val);
        list.push_back(nullopt);
        vector<Node*> queue;
        queue.push_back(root);
        size_t head = 0;
        while (head < queue.size()) {
            Node* cur = queue[head];
            head++;
            originals.insert(cur);
            for (Node* kid : cur->children) {
                list.push_back(kid->val);
                queue.push_back(kid);
            }
            list.push_back(nullopt);
        }
    }
    Node* fresh = nullptr;
    if (!list.empty()) {
        fresh = new Node(*list[0]);
        vector<Node*> built;
        built.push_back(fresh);
        size_t head = 0;
        size_t k = 2;
        while (k < list.size()) {
            Node* cur = built[head];
            head++;
            while (k < list.size() && list[k].has_value()) {
                Node* kid = new Node(*list[k]);
                cur->children.push_back(kid);
                built.push_back(kid);
                k++;
            }
            k++;
        }
    }
    vector<optional<int>> serial;
    bool shared = false;
    if (fresh != nullptr) {
        serial.push_back(fresh->val);
        serial.push_back(nullopt);
        vector<Node*> again;
        again.push_back(fresh);
        size_t head = 0;
        while (head < again.size()) {
            Node* cur = again[head];
            head++;
            shared = shared || originals.count(cur) > 0;
            for (Node* kid : cur->children) {
                serial.push_back(kid->val);
                again.push_back(kid);
            }
            serial.push_back(nullopt);
        }
    }
    while (!serial.empty() && !serial.back().has_value()) serial.pop_back();
    Result r;
    r.serial = serial;
    r.deepCopy = !shared;
    return r;
}
