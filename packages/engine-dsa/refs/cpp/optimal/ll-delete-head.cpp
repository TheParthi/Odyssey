struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    head = head->next;
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
