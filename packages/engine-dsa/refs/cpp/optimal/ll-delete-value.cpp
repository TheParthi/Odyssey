struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values, int x) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    if (head->val == x) {
        head = head->next;
    } else {
        Node* prev = head;
        while (prev->next != nullptr && prev->next->val != x) prev = prev->next;
        if (prev->next != nullptr) prev->next = prev->next->next;
    }
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
