struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
    DNode(int v) : val(v) {}
};

static DNode* build(const vector<int>& values) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode(values[i]);
        node->next = head;
        if (head) head->prev = node;
        head = node;
    }
    return head;
}

static vector<int> toVector(DNode* head) {
    vector<int> out;
    for (DNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}

vector<int> solve(vector<int>& values, int key) {
    DNode* head = build(values);
    DNode* cur = head;
    while (cur) {
        DNode* after = cur->next;
        if (cur->val == key) {
            if (cur->prev) cur->prev->next = after;
            else head = after;
            if (after) after->prev = cur->prev;
            delete cur;
        }
        cur = after;
    }
    return toVector(head);
}
