struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values, int x, int val) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    if (head->val == x) {
        head = new Node{val, head};
    } else {
        Node* prev = head;
        while (prev->next != nullptr && prev->next->val != x) prev = prev->next;
        if (prev->next != nullptr) prev->next = new Node{val, prev->next};
    }
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
