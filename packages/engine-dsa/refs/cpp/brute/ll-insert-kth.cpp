struct SNode {
    int val;
    SNode* next = nullptr;
};

static SNode* buildList(const vector<int>& values) {
    SNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new SNode{values[i], head};
    return head;
}

static int clampIndex(int i, size_t n) {
    return i < 0 ? max((int)n + i, 0) : min(i, (int)n);
}

vector<int> solve(vector<int>& values, int x, int k) {
    vector<int> arr;
    for (SNode* cur = buildList(values); cur; cur = cur->next) arr.push_back(cur->val);
    arr.insert(arr.begin() + clampIndex(k - 1, arr.size()), x);
    vector<int> out;
    for (SNode* cur = buildList(arr); cur; cur = cur->next) out.push_back(cur->val);
    return out;
}
