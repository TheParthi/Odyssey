struct LNode {
    int val;
    LNode* next;
};

LNode* buildList(const vector<int>& a) {
    LNode* head = nullptr;
    for (int i = (int)a.size() - 1; i >= 0; i--) head = new LNode{a[i], head};
    return head;
}

vector<int> solve(vector<int>& a, vector<int>& b) {
    vector<int> arr;
    for (LNode* cur = buildList(a); cur; cur = cur->next) arr.push_back(cur->val);
    for (LNode* cur = buildList(b); cur; cur = cur->next) arr.push_back(cur->val);
    sort(arr.begin(), arr.end());
    vector<int> out;
    for (LNode* cur = buildList(arr); cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
