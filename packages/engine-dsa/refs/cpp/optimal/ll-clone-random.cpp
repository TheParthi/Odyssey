struct RNode {
    int val;
    RNode* next = nullptr;
    RNode* random = nullptr;
    RNode(int v) : val(v) {}
};

Result solve(vector<int>& values, vector<int>& randoms) {
    int n = values.size();
    vector<RNode*> nodes(n);
    for (int i = 0; i < n; i++) nodes[i] = new RNode(values[i]);
    for (int i = 0; i < n; i++) {
        nodes[i]->next = i + 1 < n ? nodes[i + 1] : nullptr;
        nodes[i]->random = randoms[i] == -1 ? nullptr : nodes[randoms[i]];
    }
    RNode* head = nodes[0];
    for (RNode* cur = head; cur; cur = cur->next->next) {
        RNode* copy = new RNode(cur->val);
        copy->next = cur->next;
        cur->next = copy;
    }
    for (RNode* cur = head; cur; cur = cur->next->next)
        if (cur->random) cur->next->random = cur->random->next;
    RNode* copyHead = head->next;
    for (RNode* cur = head; cur; cur = cur->next) {
        RNode* copy = cur->next;
        cur->next = copy->next;
        if (copy->next) copy->next = copy->next->next;
    }
    unordered_set<RNode*> originals(nodes.begin(), nodes.end());
    unordered_map<RNode*, int> pos;
    int k = 0;
    for (RNode* c = copyHead; c; c = c->next) pos[c] = k++;
    Result res;
    res.fresh = true;
    for (RNode* c = copyHead; c; c = c->next) {
        int r = c->random ? pos[c->random] : -1;
        res.clone.push_back(to_string(c->val) + "(" + to_string(r) + ")");
        res.fresh = res.fresh && !originals.count(c) && (!c->random || !originals.count(c->random));
    }
    res.intact = true;
    for (int i = 0; i < n; i++) res.intact = res.intact && nodes[i]->next == (i + 1 < n ? nodes[i + 1] : nullptr);
    return res;
}
