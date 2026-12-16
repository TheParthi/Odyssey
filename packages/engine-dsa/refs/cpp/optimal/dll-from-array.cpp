struct Node {
    int val;
    Node* prev;
    Node* next;
};

vector<int> solve(vector<int>& values) {
    Node* head = nullptr;
    Node* tail = nullptr;
    for (int v : values) {
        Node* node = new Node{v, tail, nullptr};
        if (tail == nullptr) head = node;
        else tail->next = node;
        tail = node;
    }
    // Walk forward to the last node, then read the list backwards through prev links.
    Node* last = nullptr;
    for (Node* cur = head; cur != nullptr; cur = cur->next) last = cur;
    vector<int> out;
    for (Node* cur = last; cur != nullptr; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
