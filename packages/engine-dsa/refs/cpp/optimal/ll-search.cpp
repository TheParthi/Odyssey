struct Node {
    int val;
    Node* next;
};

bool solve(vector<int>& values, int key) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    for (Node* cur = head; cur != nullptr; cur = cur->next) {
        if (cur->val == key) return true;
    }
    return false;
}
