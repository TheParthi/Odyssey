struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
};

static DNode* buildList(const vector<int>& values) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode{values[i], nullptr, head};
        if (head) head->prev = node;
        head = node;
    }
    return head;
}

static int clampIndex(int i, size_t n) {
    return i < 0 ? max((int)n + i, 0) : min(i, (int)n);
}

vector<int> solve(vector<int>& values, int pos) {
    vector<int> arr;
    for (DNode* cur = buildList(values); cur; cur = cur->next) arr.push_back(cur->val);
    int at = clampIndex(pos - 1, arr.size());
    if (at < (int)arr.size()) arr.erase(arr.begin() + at);
    DNode* last = nullptr;
    for (DNode* cur = buildList(arr); cur; cur = cur->next) last = cur;
    vector<int> out;
    for (DNode* cur = last; cur; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
