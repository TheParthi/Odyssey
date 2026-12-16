struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
    DNode(int v) : val(v) {}
};

static DNode* build(const vector<int>& values) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode(values[i]);
        node->next = head;
        if (head) head->prev = node;
        head = node;
    }
    return head;
}

static vector<int> toVector(DNode* head) {
    vector<int> out;
    for (DNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}

vector<vector<int>> solve(vector<int>& values, int target) {
    DNode* head = build(values);
    vector<vector<int>> pairs;
    if (!head) return pairs;
    DNode* right = head;
    while (right->next) right = right->next;
    DNode* left = head;
    while (left->val < right->val) {
        int sum = left->val + right->val;
        if (sum == target) {
            pairs.push_back({left->val, right->val});
            left = left->next;
            right = right->prev;
        } else if (sum < target) {
            left = left->next;
        } else {
            right = right->prev;
        }
    }
    return pairs;
}
