struct Node {
    int val;
    Node* prev;
    Node* next;
};

vector<int> solve(vector<int>& values, int x) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) {
        Node* node = new Node{values[i], nullptr, head};
        if (head != nullptr) head->prev = node;
        head = node;
    }
    Node* tail = head;
    while (tail->next != nullptr) tail = tail->next;
    Node* node = new Node{x, tail->prev, tail};
    if (tail->prev != nullptr) tail->prev->next = node;
    else head = node;
    tail->prev = node;
    // Walk forward to the last node, then read the list backwards through prev links.
    Node* last = nullptr;
    for (Node* cur = head; cur != nullptr; cur = cur->next) last = cur;
    vector<int> out;
    for (Node* cur = last; cur != nullptr; cur = cur->prev) out.push_back(cur->val);
    reverse(out.begin(), out.end());
    return out;
}
