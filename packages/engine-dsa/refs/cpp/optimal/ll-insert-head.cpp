struct Node {
    int val;
    Node* next;
};

vector<int> solve(vector<int>& values, int x) {
    Node* head = nullptr;
    for (int i = (int)values.size() - 1; i >= 0; i--) head = new Node{values[i], head};
    head = new Node{x, head};
    vector<int> out;
    for (Node* cur = head; cur != nullptr; cur = cur->next) out.push_back(cur->val);
    return out;
}
