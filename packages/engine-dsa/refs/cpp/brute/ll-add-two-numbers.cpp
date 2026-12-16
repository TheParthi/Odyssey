struct LNode {
    int val;
    LNode* next;
};

LNode* buildList(const vector<int>& a) {
    LNode* head = nullptr;
    for (int i = (int)a.size() - 1; i >= 0; i--) head = new LNode{a[i], head};
    return head;
}

long long toNumber(LNode* head) {
    long long x = 0, place = 1;
    for (LNode* cur = head; cur; cur = cur->next) {
        x += cur->val * place;
        place *= 10;
    }
    return x;
}

vector<int> solve(vector<int>& a, vector<int>& b) {
    long long total = toNumber(buildList(a)) + toNumber(buildList(b));
    LNode dummy{0, nullptr};
    LNode* tail = &dummy;
    do {
        tail->next = new LNode{(int)(total % 10), nullptr};
        tail = tail->next;
        total /= 10;
    } while (total > 0);
    vector<int> out;
    for (LNode* cur = dummy.next; cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
