struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

DNode* buildDll(const vector<int>& vals) {
    DNode* head = nullptr;
    for (int i = (int)vals.size() - 1; i >= 0; i--) {
        DNode* node = new DNode{vals[i], nullptr, head};
        if (head) head->prev = node;
        head = node;
    }
    return head;
}

vector<int> solve(vector<int>& values, int pos, int x) {
    DNode* head = buildDll(values);
    vector<int> arr;
    for (DNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    arr.insert(arr.begin() + (pos - 1), x);
    head = buildDll(arr);
    DNode* last = nullptr;
    for (DNode* cur = head; cur; cur = cur->next) last = cur;
    vector<int> out;
    for (DNode* cur = last; cur; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
