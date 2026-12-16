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

vector<int> solve(vector<int>& values) {
    SNode* head = build(values);
    SNode* lastNotNine = nullptr;
    for (SNode* cur = head; cur; cur = cur->next) if (cur->val != 9) lastNotNine = cur;
    if (!lastNotNine) {
        head = new SNode(1, head);
        lastNotNine = head;
    } else {
        lastNotNine->val++;
    }
    for (SNode* cur = lastNotNine->next; cur; cur = cur->next) cur->val = 0;
    return toVector(head);
}
