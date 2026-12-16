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
    SNode zero(-1, nullptr), one(-1, nullptr), two(-1, nullptr);
    SNode* tails[3] = {&zero, &one, &two};
    for (SNode* cur = head; cur; cur = cur->next) {
        tails[cur->val]->next = cur;
        tails[cur->val] = cur;
    }
    tails[2]->next = nullptr;
    tails[1]->next = two.next;
    tails[0]->next = one.next;
    return toVector(zero.next);
}
