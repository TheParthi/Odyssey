struct Node {
    int val;
    Node* next;
};

int solve(vector<int>& values) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    int count = 0;
    for (Node* cur = head; cur != nullptr; cur = cur->next) count++;
    return count;
}
