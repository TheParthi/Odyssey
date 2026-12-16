struct LNode {
    int val;
    LNode* next;
};

int solve(vector<int>& values, int pos) {
    LNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new LNode{values[i], head};
    if (pos >= 0) {
        LNode* at = head;
        for (int i = 0; i < pos; i++) at = at->next;
        LNode* tail = head;
        while (tail->next) tail = tail->next;
        tail->next = at;
    }
    unordered_map<LNode*, int> seen;
    int step = 0;
    for (LNode* cur = head; cur; cur = cur->next) {
        auto it = seen.find(cur);
        if (it != seen.end()) return step - it->second;
        seen[cur] = step++;
    }
    return 0;
}
