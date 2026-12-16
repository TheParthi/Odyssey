struct Node {
    int val;
    Node* prev;
    Node* next;
};

vector<int> solve(vector<int>& values, int pos) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        Node* node = new Node{values[i], nullptr, head};
        if (head != nullptr) head->prev = node;
        head = node;
    }
    Node* node = head;
    for (int s = 1; s < pos; s++) node = node->next;
    node->prev->next = node->next;
    if (node->next != nullptr) node->next->prev = node->prev;
    node->prev = nullptr;
    node->next = nullptr;
    // Walk forward to the last node, then read the list backwards through prev links.
    Node* last = nullptr;
    for (Node* cur = head; cur != nullptr; cur = cur->next) last = cur;
    vector<int> out;
    for (Node* cur = last; cur != nullptr; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
