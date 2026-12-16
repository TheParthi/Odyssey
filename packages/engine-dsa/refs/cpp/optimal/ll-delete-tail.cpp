struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    if (head->next == nullptr) {
        head = nullptr;
    } else {
        Node* cur = head;
        while (cur->next->next != nullptr) cur = cur->next;
        cur->next = nullptr;
    }
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
