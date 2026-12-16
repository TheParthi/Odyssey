struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
    DNode(int v) : val(v) {}
};

vector<int> solve(vector<int>& values) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode(values[i]);
        node->next = head;
        if (head) head->prev = node;
        head = node;
    }
    DNode* old = head;
    head = head->next;
    if (head) head->prev = nullptr;
    delete old;
    vector<int> out;
    for (DNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}
