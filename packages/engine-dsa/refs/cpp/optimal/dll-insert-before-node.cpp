struct DNode {
    int val;
    DNode* prev = nullptr;
    DNode* next = nullptr;
    DNode(int v) : val(v) {}
};

vector<int> solve(vector<int>& values, int pos, int x) {
    DNode* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        DNode* node = new DNode(values[i]);
        node->next = head;
        if (head) head->prev = node;
        head = node;
    }
    DNode* node = head;
    for (int s = 1; s < pos; s++) node = node->next;
    DNode* fresh = new DNode(x);
    fresh->prev = node->prev;
    fresh->next = node;
    node->prev->next = fresh;
    node->prev = fresh;
    vector<int> out;
    for (DNode* p = head; p; p = p->next) out.push_back(p->val);
    return out;
}
