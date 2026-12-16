struct RNode {
    int val;
    RNode* next = nullptr;
    RNode* random = nullptr;
};

Result solve(vector<int>& values, vector<int>& randoms) {
    int n = values.size();
    vector<RNode*> nodes;
    for (int v : values) nodes.push_back(new RNode{v});
    for (int i = 0; i < n; i++) {
        nodes[i]->next = i + 1 < n ? nodes[i + 1] : nullptr;
        nodes[i]->random = randoms[i] == -1 ? nullptr : nodes[randoms[i]];
    }
    RNode* head = nodes[0];
    unordered_map<RNode*, RNode*> copyOf;
    for (RNode* cur = head; cur; cur = cur->next) copyOf[cur] = new RNode{cur->val};
    for (RNode* cur = head; cur; cur = cur->next) {
        RNode* copy = copyOf[cur];
        copy->next = cur->next ? copyOf[cur->next] : nullptr;
        copy->random = cur->random ? copyOf[cur->random] : nullptr;
    }
    RNode* copyHead = copyOf[head];
    unordered_map<RNode*, int> pos;
    int k = 0;
    for (RNode* c = copyHead; c; c = c->next) pos[c] = k++;
    unordered_set<RNode*> original(nodes.begin(), nodes.end());
    vector<string> clone;
    bool fresh = true;
    for (RNode* c = copyHead; c; c = c->next) {
        int r = c->random ? pos[c->random] : -1;
        clone.push_back(to_string(c->val) + "(" + to_string(r) + ")");
        fresh = fresh && !original.count(c) && !(c->random && original.count(c->random));
    }
    bool intact = true;
    for (int i = 0; i < n; i++)
        if (nodes[i]->next != (i + 1 < n ? nodes[i + 1] : nullptr)) intact = false;
    return Result{clone, fresh, intact};
}
