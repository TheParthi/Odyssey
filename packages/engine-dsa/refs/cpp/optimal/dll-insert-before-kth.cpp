struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
    DNode(int v) : val(v) {}
};

vector<int> solve(vector<int>& values, int x, int k) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode(values[i]);
        node->next = head;
        if (head) head->prev = node;
        head = node;
    }
    DNode* cur = head;
    for (int s = 1; s < k; s++) cur = cur->next;
    DNode* node = new DNode(x);
    node->prev = cur->prev;
    node->next = cur;
    if (cur->prev) cur->prev->next = node;
    else head = node;
    cur->prev = node;
    vector<int> out;
    for (DNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}
