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

vector<int> solve(vector<int>& values, int key) {
    DNode* head = buildDll(values);
    vector<int> arr;
    for (DNode* cur = head; cur; cur = cur->next) arr.push_back(cur->val);
    for (int i = (int)arr.size() - 1; i >= 0; i--) if (arr[i] == key) arr.erase(arr.begin() + i);
    head = buildDll(arr);
    DNode* last = nullptr;
    for (DNode* cur = head; cur; cur = cur->next) last = cur;
    vector<int> out;
    for (DNode* cur = last; cur; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
