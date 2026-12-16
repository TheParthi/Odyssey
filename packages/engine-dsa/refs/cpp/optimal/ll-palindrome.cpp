struct SNode {
    int val;
    SNode* next;
    SNode(int v, SNode* n) : val(v), next(n) {}
};

static SNode* build(const vector<int>& v) {
    SNode* head = nullptr;
    for (int i = (int)v.size() - 1; i >= 0; i--) head = new SNode(v[i], head);
    return head;
}

static vector<int> toVector(SNode* head) {
    vector<int> out;
    for (SNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}

static SNode* reverseList(SNode* cur) {
    SNode* prev = nullptr;
    while (cur) {
        SNode* nxt = cur->next;
        cur->next = prev;
        prev = cur;
        cur = nxt;
    }
    return prev;
}

bool solve(vector<int>& values) {
    SNode* head = build(values);
    SNode* slow = head;
    SNode* fast = head;
    while (fast->next && fast->next->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    SNode* second = reverseList(slow->next);
    bool ok = true;
    for (SNode *a = head, *b = second; b; a = a->next, b = b->next) {
        if (a->val != b->val) { ok = false; break; }
    }
    slow->next = reverseList(second);
    return ok;
}
