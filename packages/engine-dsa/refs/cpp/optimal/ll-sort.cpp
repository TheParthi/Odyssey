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

static SNode* mergeLists(SNode* a, SNode* b) {
    SNode dummy(0, nullptr);
    SNode* tail = &dummy;
    while (a && b) {
        if (a->val <= b->val) { tail->next = a; a = a->next; }
        else { tail->next = b; b = b->next; }
        tail = tail->next;
    }
    tail->next = a ? a : b;
    return dummy.next;
}

static SNode* sortList(SNode* h) {
    if (!h || !h->next) return h;
    SNode* slow = h;
    SNode* fast = h->next;
    while (fast && fast->next) {
        slow = slow->next;
        fast = fast->next->next;
    }
    SNode* right = slow->next;
    slow->next = nullptr;
    return mergeLists(sortList(h), sortList(right));
}

vector<int> solve(vector<int>& values) {
    return toVector(sortList(build(values)));
}
